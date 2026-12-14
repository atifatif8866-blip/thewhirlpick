/* Whirlpick (thewhirlpick.com) settings. This is the ONLY file you need to edit to turn on analytics, ads or the contact form.
   Put your ID between the quotes, save, and upload this file again. Leave "" for anything you do not use. */
window.SITE_CONFIG = {
  ga4: "",              // Google Analytics 4 ID, e.g. "G-XXXXXXX"
  gtm: "",              // Google Tag Manager ID (optional), e.g. "GTM-XXXXXXX"
  adsense: "ca-pub-1254154132941998", // AdSense publisher ID, e.g. "ca-pub-XXXXXXXXXXXX"
  clarity: "",          // Microsoft Clarity ID (optional)
  contactFormKey: "",   // Web3Forms access key (free) — or set formEndpoint instead
  formEndpoint: "",     // Formspree endpoint, used instead of Web3Forms if filled
  contactEmail: "resolver@thewhirlpick.com", // shown on the Contact page and used if no form service is set
  consentRequired: true, // show the cookie banner
  consentVersion: 1,     // raise this number to ask every visitor for consent again
  consentText: {},       // optional: override banner title, text and button labels, e.g. { title: "Cookies", accept: "OK" }
  showDoNotSell: false,  // true = show the "Do Not Sell or Share My Personal Information" footer link (California)
  customHead: [],        // extra <head> snippets (strings)
  customBody: []         // extra end-of-body snippets (strings)
};
if (window.SITE_CONFIG.adsense) document.documentElement.classList.add('has-ads');
