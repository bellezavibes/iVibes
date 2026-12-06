// Public client configuration for the Belleza Vibes website.
// Replace the placeholder with your Azure API Management gateway origin.
// Do not place APIM subscription keys, secrets, or private credentials in this file.
const BELLEZA_CONFIG = {
  API_BASE_URL: "https://ibellezavibes-cub2ewd0bfgca4gd.eastasia-01.azurewebsites.net/api",
  LIST_APPOINTMENTS_PATH: "/listAppointments",
  SUBMIT_APPOINTMENT_PATH: "/submitappointment ",
  PRICING: {
    offers: [
      { name: "Refreshing Facial", currency: "S$", amount: 29, bookingService: "Facial Treatments", promoText: "S$ 29 offer" },
      { name: "Full leg Wax", currency: "S$", amount: 39, bookingService: "Waxing", promoText: "S$ 39 offer" },
      { name: "Hot Oil Head Massage", currency: "S$", amount: 38, bookingService: "Head Oil Massage", promoText: "S$ 38 offer" },
      { name: "First Trial Facial", currency: "S$", amount: 39, bookingService: "Facial Treatments", promoText: "S$ 39 offer" },
      { name: "Eyebrow Threading", currency: "S$", amount: 8, bookingService: "Eyebrow Threading", promoText: "S$ 8 offer" },
      { name: "Student discount", displayPrice: "10% off", promoText: "10% off" },
    ],
  },
};

export default BELLEZA_CONFIG;
