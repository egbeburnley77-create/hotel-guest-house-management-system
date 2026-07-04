-- ============================================================================
--  PATCH — let a guest record a payment for their OWN booking (used by the
--  simulated card-payment flow). Staff still manage all payments.
--  Run in the Supabase SQL Editor if you already deployed schema.sql.
-- ============================================================================
drop policy if exists "payments_guest_insert" on public.payments;
create policy "payments_guest_insert" on public.payments
  for insert to authenticated
  with check (
    public.is_staff()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and public.owns_guest(b.guest_id)
    )
  );
