// Public client configuration for the Belleza Vibes static website.
// Replace the placeholder with your Azure API Management gateway origin.
// Do not place APIM subscription keys, secrets, or private credentials in this file.
window.BELLEZA_CONFIG = {
  API_BASE_URL: "https://ibellezavibes-cub2ewd0bfgca4gd.eastasia-01.azurewebsites.net/api",
  LIST_APPOINTMENTS_PATH: "/listAppointments",
  SUBMIT_APPOINTMENT_PATH: "/submitappointment ",
  functionKey: process.env.AZURE_FUNCTION_KEY
};
