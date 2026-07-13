const strings = {
  en: {
    welcome:
      '👋 *Welcome to StakeDX*\n\nSell your USDT for INR — fast, secure, and at the best rates.\n\nChoose an option below to get started.',
    menu_sell: '💰 Sell USDT',
    menu_history: '📜 Order History',
    menu_track: '🔍 Track Order',
    menu_rates: '📈 Live Rates',
    menu_support: '🆘 Support',
    menu_faq: '❓ FAQ',
    menu_lang: '🌐 Language',
    ask_amount: 'Enter the amount of USDT you want to sell (minimum {min} USDT):',
    invalid_amount: '⚠️ Please enter a valid number.',
    amount_too_low: '⚠️ Minimum order amount is {min} USDT.',
    amount_too_high: '⚠️ Maximum order amount is {max} USDT.',
    ask_network: 'Select the network you will send USDT from:',
    rate_preview:
      '📊 *Order Summary*\n\nAmount: {amount} USDT\nNetwork: {network}\nRate: ₹{rate}/USDT\nNetwork Fee: ₹{fee}\n*You will receive: ₹{inr}*\n\nConfirm to proceed?',
    confirm: '✅ Confirm',
    cancel: '❌ Cancel',
    order_created:
      '✅ *Order Created*\nOrder ID: `{orderNumber}`\n\nSend exactly *{amount} USDT* ({network}) to:\n`{wallet}`\n\n⚠️ Send on the correct network only. Wrong-network transfers cannot be recovered.\n\nOnce sent, tap below to submit your Transaction Hash (TXID).',
    submit_txid: '📤 Submit TXID',
    ask_txid: 'Paste your Transaction Hash (TXID):',
    invalid_txid: '⚠️ That doesn\'t look like a valid TXID for {network}. Please check and try again.',
    ask_payout_method: 'How would you like to receive your INR?',
    payout_upi: 'UPI',
    payout_bank: 'Bank Transfer',
    ask_upi: 'Enter your UPI ID (e.g. name@bank):',
    invalid_upi: '⚠️ Invalid UPI ID format. Try again (e.g. name@okhdfcbank).',
    ask_bank_name: 'Enter the account holder name:',
    ask_bank_account: 'Enter the account number:',
    ask_bank_ifsc: 'Enter the IFSC code:',
    invalid_ifsc: '⚠️ Invalid IFSC format. Example: HDFC0001234',
    order_submitted:
      '✅ *Order Submitted*\nOrder ID: `{orderNumber}`\nStatus: Awaiting Confirmation\n\nWe\'ll notify you as your order progresses. Use "Track Order" anytime to check status.',
    ask_track_id: 'Enter your Order ID (e.g. SDX-2026-000001):',
    order_not_found: '⚠️ No order found with that ID.',
    no_orders: 'You have no orders yet. Tap "Sell USDT" to get started.',
    support_msg: '🆘 Need help? Contact our support team:\n{support}',
    back: '⬅️ Back',
  },
  hi: {
    welcome:
      '👋 *StakeDX में आपका स्वागत है*\n\nअपना USDT INR में बेचें — तेज़, सुरक्षित और सबसे अच्छे रेट पर।\n\nशुरू करने के लिए नीचे विकल्प चुनें।',
    menu_sell: '💰 USDT बेचें',
    menu_history: '📜 ऑर्डर हिस्ट्री',
    menu_track: '🔍 ऑर्डर ट्रैक करें',
    menu_rates: '📈 लाइव रेट्स',
    menu_support: '🆘 सहायता',
    menu_faq: '❓ सामान्य प्रश्न',
    menu_lang: '🌐 भाषा',
    ask_amount: 'आप कितना USDT बेचना चाहते हैं? (न्यूनतम {min} USDT):',
    invalid_amount: '⚠️ कृपया एक वैध संख्या दर्ज करें।',
    amount_too_low: '⚠️ न्यूनतम ऑर्डर राशि {min} USDT है।',
    amount_too_high: '⚠️ अधिकतम ऑर्डर राशि {max} USDT है।',
    ask_network: 'आप किस नेटवर्क से USDT भेजेंगे?',
    rate_preview:
      '📊 *ऑर्डर सारांश*\n\nराशि: {amount} USDT\nनेटवर्क: {network}\nरेट: ₹{rate}/USDT\nनेटवर्क फीस: ₹{fee}\n*आपको मिलेगा: ₹{inr}*\n\nआगे बढ़ें?',
    confirm: '✅ पुष्टि करें',
    cancel: '❌ रद्द करें',
    order_created:
      '✅ *ऑर्डर बन गया*\nऑर्डर ID: `{orderNumber}`\n\nठीक *{amount} USDT* ({network}) इस पते पर भेजें:\n`{wallet}`\n\n⚠️ केवल सही नेटवर्क पर भेजें। गलत नेटवर्क पर भेजा गया पैसा वापस नहीं मिलेगा।\n\nभेजने के बाद, अपना Transaction Hash (TXID) सबमिट करें।',
    submit_txid: '📤 TXID सबमिट करें',
    ask_txid: 'अपना Transaction Hash (TXID) पेस्ट करें:',
    invalid_txid: '⚠️ यह {network} के लिए मान्य TXID नहीं लगता। कृपया दोबारा जांचें।',
    ask_payout_method: 'आप INR कैसे प्राप्त करना चाहेंगे?',
    payout_upi: 'UPI',
    payout_bank: 'बैंक ट्रांसफर',
    ask_upi: 'अपनी UPI ID दर्ज करें (जैसे name@bank):',
    invalid_upi: '⚠️ अमान्य UPI ID। दोबारा प्रयास करें (जैसे name@okhdfcbank)।',
    ask_bank_name: 'खाताधारक का नाम दर्ज करें:',
    ask_bank_account: 'खाता संख्या दर्ज करें:',
    ask_bank_ifsc: 'IFSC कोड दर्ज करें:',
    invalid_ifsc: '⚠️ अमान्य IFSC फॉर्मेट। उदाहरण: HDFC0001234',
    order_submitted:
      '✅ *ऑर्डर सबमिट हो गया*\nऑर्डर ID: `{orderNumber}`\nस्टेटस: पुष्टि की प्रतीक्षा में\n\nहम आपको अपडेट करते रहेंगे। स्टेटस देखने के लिए कभी भी "ऑर्डर ट्रैक करें" का उपयोग करें।',
    ask_track_id: 'अपना ऑर्डर ID दर्ज करें (जैसे SDX-2026-000001):',
    order_not_found: '⚠️ इस ID से कोई ऑर्डर नहीं मिला।',
    no_orders: 'आपका अभी तक कोई ऑर्डर नहीं है। शुरू करने के लिए "USDT बेचें" पर टैप करें।',
    support_msg: '🆘 मदद चाहिए? हमारी सपोर्ट टीम से संपर्क करें:\n{support}',
    back: '⬅️ वापस',
  },
};

function t(lang, key, vars = {}) {
  const dict = strings[lang] || strings.en;
  let str = dict[key] || strings.en[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replace(`{${k}}`, v);
  }
  return str;
}

module.exports = { t };
