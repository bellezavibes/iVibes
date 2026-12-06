# iVibes
website belleza vibes

## Appointment API

The appointment UI uses the Static Web App's linked API at
`/api/listappointments` and `/api/submitappointment`. The linked API handles
backend authentication; do not expose its function or APIM keys in frontend
build variables.

For local Vite development, set `VITE_API_TARGET` to the backend origin and
provide `AZURE_FUNCTION_KEY` and `APIM_SUBSCRIPTION_KEY` in the ignored `.env`
file. The Vite development proxy forwards both headers.

Offer names, currencies, prices, associated booking services, and promo text
are configured in the `PRICING.offers` array in `config.js`. Each offer's
booking link adds its promo to the appointment's Special requests field.
