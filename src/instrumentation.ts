export async function register() {
  // Next replaces NEXT_RUNTIME at compile time and drops the other branch.
  // A static import here is still bundled for Edge, where Payload's Node-only
  // file-type usage (`fileTypeFromFile`) cannot resolve.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return;
    }

    const { setupStripeTicketSalesCron } = await import(
      './payload/services/stripeTicketSalesCron'
    );
    const { setupPretixDoorCron } = await import(
      './payload/services/pretixDoorCron'
    );

    setupStripeTicketSalesCron();
    setupPretixDoorCron();
  }
}
