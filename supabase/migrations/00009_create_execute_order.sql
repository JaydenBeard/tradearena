-- Atomic order execution function
-- Runs inside a single transaction to prevent race conditions
create or replace function public.execute_order(
  p_order_id uuid,
  p_execution_price numeric default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order record;
  v_portfolio record;
  v_position record;
  v_price numeric(15,6);
  v_total_cost numeric(15,2);
  v_new_quantity numeric(15,6);
  v_new_avg_cost numeric(15,6);
  v_trade_id uuid;
begin
  -- 1. Get the order
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return jsonb_build_object('success', false, 'error', 'Order not found');
  end if;

  if v_order.status not in ('pending', 'open') then
    return jsonb_build_object('success', false, 'error', 'Order is not executable');
  end if;

  -- 2. Lock the portfolio row to prevent concurrent modifications
  select * into v_portfolio
  from public.portfolios
  where id = v_order.portfolio_id
  for update;

  -- 3. Get execution price (provided or from market data)
  if p_execution_price is not null then
    v_price := p_execution_price;
  else
    select price into v_price
    from public.market_data_cache
    where symbol = v_order.symbol;

    if v_price is null then
      return jsonb_build_object('success', false, 'error', 'No market price available');
    end if;
  end if;

  -- 4. Calculate total cost
  v_total_cost := round((v_price * v_order.quantity)::numeric, 2);

  -- 5. Validate buying power
  if v_order.side = 'buy' then
    if v_portfolio.cash_balance < v_total_cost then
      return jsonb_build_object('success', false, 'error', 'Insufficient funds',
        'required', v_total_cost, 'available', v_portfolio.cash_balance);
    end if;
  end if;

  -- 6. Update portfolio cash balance
  if v_order.side = 'buy' then
    update public.portfolios
    set cash_balance = cash_balance - v_total_cost,
        updated_at = now()
    where id = v_order.portfolio_id;
  else
    update public.portfolios
    set cash_balance = cash_balance + v_total_cost,
        updated_at = now()
    where id = v_order.portfolio_id;
  end if;

  -- 7. Upsert position
  select * into v_position
  from public.positions
  where portfolio_id = v_order.portfolio_id
    and symbol = v_order.symbol
    and asset_type = v_order.asset_type
    and strike_price is not distinct from null
    and expiration_date is not distinct from null;

  if v_order.side = 'buy' then
    if v_position.id is not null then
      -- Update existing position: recalculate avg cost basis
      v_new_quantity := v_position.quantity + v_order.quantity;
      v_new_avg_cost := ((v_position.avg_cost_basis * v_position.quantity) + (v_price * v_order.quantity)) / v_new_quantity;

      update public.positions
      set quantity = v_new_quantity,
          avg_cost_basis = v_new_avg_cost,
          current_price = v_price,
          updated_at = now()
      where id = v_position.id;
    else
      -- Create new position
      insert into public.positions (portfolio_id, symbol, asset_type, quantity, avg_cost_basis, current_price)
      values (v_order.portfolio_id, v_order.symbol, v_order.asset_type, v_order.quantity, v_price, v_price);
    end if;
  else -- sell
    if v_position.id is null then
      return jsonb_build_object('success', false, 'error', 'No position to sell');
    end if;

    if v_position.quantity < v_order.quantity then
      return jsonb_build_object('success', false, 'error', 'Insufficient shares',
        'held', v_position.quantity, 'requested', v_order.quantity);
    end if;

    v_new_quantity := v_position.quantity - v_order.quantity;

    if v_new_quantity = 0 then
      delete from public.positions where id = v_position.id;
    else
      update public.positions
      set quantity = v_new_quantity,
          current_price = v_price,
          updated_at = now()
      where id = v_position.id;
    end if;
  end if;

  -- 8. Insert trade record
  insert into public.trades (order_id, portfolio_id, symbol, side, quantity, price, total_value)
  values (v_order.id, v_order.portfolio_id, v_order.symbol, v_order.side, v_order.quantity, v_price, v_total_cost)
  returning id into v_trade_id;

  -- 9. Insert transaction ledger entry
  insert into public.transactions (portfolio_id, type, description, amount, balance_after, reference_id)
  values (
    v_order.portfolio_id,
    'trade',
    v_order.side || ' ' || v_order.quantity || ' ' || v_order.symbol || ' @ $' || v_price,
    case when v_order.side = 'buy' then -v_total_cost else v_total_cost end,
    (select cash_balance from public.portfolios where id = v_order.portfolio_id),
    v_trade_id
  );

  -- 10. Update order status
  update public.orders
  set status = 'filled',
      filled_quantity = v_order.quantity,
      filled_price = v_price,
      filled_at = now()
  where id = v_order.id;

  return jsonb_build_object(
    'success', true,
    'trade_id', v_trade_id,
    'filled_price', v_price,
    'total_cost', v_total_cost
  );
end;
$$;

-- Function to check and execute pending limit/stop orders for a symbol
create or replace function public.check_pending_orders()
returns trigger
language plpgsql
security definer
as $$
declare
  v_order record;
  v_result jsonb;
begin
  -- Find all pending/open orders for this symbol
  for v_order in
    select * from public.orders
    where symbol = new.symbol
      and status in ('pending', 'open')
    order by created_at
  loop
    -- Check if order should be triggered
    if v_order.order_type = 'limit' then
      if (v_order.side = 'buy' and new.price <= v_order.limit_price) or
         (v_order.side = 'sell' and new.price >= v_order.limit_price) then
        v_result := public.execute_order(v_order.id, v_order.limit_price);
      end if;
    elsif v_order.order_type = 'stop' then
      if (v_order.side = 'buy' and new.price >= v_order.stop_price) or
         (v_order.side = 'sell' and new.price <= v_order.stop_price) then
        v_result := public.execute_order(v_order.id, new.price);
      end if;
    elsif v_order.order_type = 'stop_limit' then
      -- Stop-limit: when stop is hit, activate as limit order
      if v_order.status = 'pending' then
        if (v_order.side = 'buy' and new.price >= v_order.stop_price) or
           (v_order.side = 'sell' and new.price <= v_order.stop_price) then
          update public.orders set status = 'open' where id = v_order.id;
        end if;
      elsif v_order.status = 'open' then
        if (v_order.side = 'buy' and new.price <= v_order.limit_price) or
           (v_order.side = 'sell' and new.price >= v_order.limit_price) then
          v_result := public.execute_order(v_order.id, v_order.limit_price);
        end if;
      end if;
    end if;
  end loop;

  return new;
end;
$$;

-- Trigger: check pending orders when market data updates
create trigger check_orders_on_price_update
  after insert or update on public.market_data_cache
  for each row execute function public.check_pending_orders();
