/**
 * Simple client-side i18n + location selectors (State/District)
 * - Language is stored in localStorage: sandTheftLanguage
 * - State/District stored in localStorage: sandTheftState, sandTheftDistrict
 * - If language is "other", we treat it as Tamil (ta)
 */

(() => {
  const STORAGE_LANG = 'sandTheftLanguage';
  const STORAGE_STATE = 'sandTheftState';
  const STORAGE_DISTRICT = 'sandTheftDistrict';

  const normalizeLang = (lang) => {
    if (!lang) return 'en';
    if (lang === 'other') return 'ta';
    if (lang === 'en' || lang === 'hi' || lang === 'ta') return lang;
    return 'en';
  };

  const translations = {
    en: {
      government: 'Government of India',
      dept: 'Public Works Department - Mining & Geology Wing',
      portalTitle: 'Sand Theft Monitoring System',
      controlDashboard: 'Control Dashboard',
      loginTitle: 'Login',
      registerTitle: 'Register New Account',
      navDashboard: 'Dashboard',
      navDevices: 'Device Controls',
      navMap: 'Live Map',
      navDetections: 'Detection Details',
      navHistory: 'Activity Log',
      navCameras: 'Camera Feeds',
      navSettings: 'Settings',
      navReports: 'Reports',
      activeSensors: 'Active Sensors',
      theftAlertsToday: 'Theft Alerts Today',
      motorsRunning: 'Motors Running',
      locationsMonitored: 'Locations Monitored',
      officerProfile: 'Officer Profile',
      systemOnline: 'System Online',
      officerId: 'Officer ID',
      fullName: 'Full Name',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      state: 'State',
      district: 'District',
      language: 'Language',
      otpOptional: 'OTP (Optional)',
      otpPlaceholder: 'Enter OTP (if received)',
      loginBtn: 'Login',
      registerBtn: 'Create Account',
      email: 'Email',
      phone: 'Phone',
      alreadyHaveAccount: 'Already have an account?',
      loginHere: 'Login Here',
      dontHaveAccount: "Don't have an account?",
      registerNewAccount: 'Register New Account',
      portalVersionHint: 'Portal Version 2.1.0 | Best viewed in Chrome, Firefox, Edge',
      uniqueIdHint: 'Unique identifier for your account',
      back: 'Back',
      logout: 'Logout',
      profile: 'Profile',
      accountDetails: 'Account Details',
      role: 'Role',
      name: 'Name',
      loginTime: 'Login time',
      selectState: '-- Select State --',
      selectDistrict: '-- Select District --',
      requiredFields: 'Please fill in all required fields.',
      passwordMismatch: 'Passwords do not match.',
      passwordMinLength: 'Password must be at least 6 characters long.',
      creatingAccount: 'Creating Account...',
      registrationSuccess: 'Registration successful! Redirecting to login...',
      registrationFailed: 'Registration failed.',
      forgotPassword: 'Forgot Password?',
      termsOfUse: 'Terms of Use',
      privacyPolicy: 'Privacy Policy',
      helpDesk: 'Help Desk',
      contact: 'Contact',
      authenticating: 'Authenticating...',
      loginSuccess: 'Login successful! Redirecting...',
      connectionError: 'Connection error. Please ensure server is running.',
      loading: 'Loading...',
      footer: '© 2024 Government of India | Powered by IT Department',
      viewFullProfile: 'View Full Profile',
      deviceControlPanel: 'Device Control Panel',
      langEnglishDefault: 'English (Default)',
      langHindi: 'Hindi',
      langTamil: 'Tamil',
      langOtherRegional: 'Other Regional Language',

      // Demo site/location names (dashboard tables + map)
      siteCauveryRiverbedSiteA: 'Cauvery Riverbed - Site A',
      siteBhavaniJunction: 'Bhavani Junction',
      siteKollidamBranch: 'Kollidam Branch',
      siteVaigaiRiver: 'Vaigai River',
      sitePalarRiver: 'Palar River',
      siteNoyyalRiver: 'Noyyal River',
      sitePennaiyarCrossing: 'Pennaiyar Crossing',
      siteAmaravathiDam: 'Amaravathi Dam',
      siteVaigaiRiverPoint1: 'Vaigai River - Point 1',
      siteNoyyalRiverCheckpoint: 'Noyyal River Checkpoint',
      sitePalarRiverSiteB: 'Palar River - Site B',
      siteAmaravathiDamZone: 'Amaravathi Dam Zone',

      // Demo durations
      duration45mins: '45 mins',
      duration2h30m: '2h 30m',
      duration1h15m: '1h 15m',
      tollgate: 'Tollgate',
      emergencyLight: 'Emergency Light',
      alarm: 'Alarm',
      power: 'Power',
      lastUpdated: 'Last updated:',
      lastTriggered: 'Last triggered:',
      lightOnOff: 'Toggle light On/Off',
      alarmActivate: 'Activate/Deactivate alarm',
      confirm: 'Confirm Action',
      cancel: 'Cancel',
      clearAll: 'Clear All',
      alertsNotifications: 'Alerts & Notifications',
      noAlerts: 'No alerts at this time',
      dismiss: 'Dismiss',
      soundOff: 'Sound Off',
      statusRunning: 'RUNNING',
      statusIdle: 'IDLE',
      statusOn: 'ON',
      statusOff: 'OFF',
      statusActive: 'ACTIVE',
      statusInactive: 'INACTIVE',
      cameraFeed: 'Camera Feed',
      liveFeedNotAvailable: 'Live Feed Not Available',
      hardwareIntegrationPending: 'Hardware Integration Pending',

      // Common labels used across dashboard popups
      normal: 'Normal',
      alert: 'Alert',
      lastChecked: 'Last Checked',
      coords: 'Coords',

      // History statuses (case status)
      caseActive: 'Active',
      caseInvestigating: 'Investigating',

      // History event types
      eventTheftDetected: 'Theft Detected',
      eventNightMovement: 'Night Movement',
      eventSensorTriggered: 'Sensor Triggered',
      eventManualOverride: 'Manual Override',
      eventVehicleDetected: 'Vehicle Detected',
      eventAlertCleared: 'Alert Cleared',
      eventRoutineCheck: 'Routine Check',
      eventBarrierActivated: 'Barrier Activated',
      eventSystemTest: 'System Test',
      eventSirenActivated: 'Siren Activated',
      eventNightPatrol: 'Night Patrol',

      // History device labels
      deviceMotionSensor: 'Motion Sensor',
      deviceIrCamera: 'IR Camera',
      devicePerimeterSensor: 'Perimeter Sensor',
      deviceBarrierGate: 'Barrier Gate',
      deviceAnprCamera: 'ANPR Camera',
      deviceSystem: 'System',
      deviceAllSensors: 'All Sensors',
      deviceAllDevices: 'All Devices',
      deviceAlertSiren: 'Alert Siren',
      deviceMobileUnit: 'Mobile Unit',

      // Dashboard (map / detection / history)
      liveLocationMap: 'Live Location Map',
      allDistricts: 'All Districts',
      allStatus: 'All Status',
      warning: 'Warning',
      detectionDetailsTiming: 'Detection Details & Timing',
      timeSinceLastAlert: 'Time Since Last Alert:',
      siteName: 'Site Name',
      gpsCoordinates: 'GPS Coordinates',
      detectionTime: 'Detection Time',
      duration: 'Duration',
      alertLevel: 'Alert Level',
      action: 'Action',
      respond: 'Respond',
      inProgress: 'In Progress',
      resolved: 'Resolved',
      activityLogHistory: 'Activity Log / History',
      searchPlaceholder: 'Search...',
      allLevels: 'All Levels',
      levelCritical: 'Critical',
      levelHigh: 'High',
      levelMedium: 'Medium',
      levelLow: 'Low',
      exportCsv: 'Export CSV',
      print: 'Print',
      dateTime: 'Date & Time',
      site: 'Site',
      eventType: 'Event Type',
      deviceTriggered: 'Device Triggered',
      status: 'Status',
      cameraFeedsComingSoon: 'Camera Feeds (Coming Soon)',

      // District labels used in dashboard demo filters
      districtTiruchirappalli: 'Tiruchirappalli',
      districtSalem: 'Salem',
      districtErode: 'Erode',
      districtThanjavur: 'Thanjavur',
      districtCuddalore: 'Cuddalore',
    },
    hi: {
      government: 'भारत सरकार',
      dept: 'लोक निर्माण विभाग - खनन एवं भूविज्ञान शाखा',
      portalTitle: 'रेत चोरी निगरानी प्रणाली',
      controlDashboard: 'कंट्रोल डैशबोर्ड',
      loginTitle: 'लॉगिन',
      registerTitle: 'नया खाता पंजीकृत करें',
      navDashboard: 'डैशबोर्ड',
      navDevices: 'डिवाइस नियंत्रण',
      navMap: 'लाइव मैप',
      navDetections: 'डिटेक्शन विवरण',
      navHistory: 'गतिविधि लॉग',
      navCameras: 'कैमरा फ़ीड',
      navSettings: 'सेटिंग्स',
      navReports: 'रिपोर्ट्स',
      activeSensors: 'सक्रिय सेंसर',
      theftAlertsToday: 'आज की चोरी चेतावनियाँ',
      motorsRunning: 'चल रहे मोटर',
      locationsMonitored: 'निगरानी स्थान',
      officerProfile: 'अधिकारी प्रोफ़ाइल',
      systemOnline: 'सिस्टम ऑनलाइन',
      officerId: 'अधिकारी आईडी',
      fullName: 'पूरा नाम',
      password: 'पासवर्ड',
      confirmPassword: 'पासवर्ड की पुष्टि करें',
      state: 'राज्य',
      district: 'जिला',
      language: 'भाषा',
      otpOptional: 'ओटीपी (वैकल्पिक)',
      otpPlaceholder: 'ओटीपी दर्ज करें (यदि मिला हो)',
      loginBtn: 'लॉगिन',
      registerBtn: 'खाता बनाएँ',
      email: 'ईमेल',
      phone: 'फ़ोन',
      alreadyHaveAccount: 'पहले से खाता है?',
      loginHere: 'यहाँ लॉगिन करें',
      dontHaveAccount: 'खाता नहीं है?',
      registerNewAccount: 'नया खाता पंजीकृत करें',
      portalVersionHint: 'पोर्टल संस्करण 2.1.0 | Chrome, Firefox, Edge में बेहतर',
      uniqueIdHint: 'आपके खाते के लिए अनोखा पहचानकर्ता',
      back: 'वापस',
      logout: 'लॉगआउट',
      profile: 'प्रोफ़ाइल',
      accountDetails: 'खाता विवरण',
      role: 'भूमिका',
      name: 'नाम',
      loginTime: 'लॉगिन समय',
      selectState: '-- राज्य चुनें --',
      selectDistrict: '-- जिला चुनें --',
      requiredFields: 'कृपया सभी आवश्यक फ़ील्ड भरें।',
      passwordMismatch: 'पासवर्ड मेल नहीं खाते।',
      passwordMinLength: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
      creatingAccount: 'खाता बनाया जा रहा है...',
      registrationSuccess: 'पंजीकरण सफल! लॉगिन पेज पर भेजा जा रहा है...',
      registrationFailed: 'पंजीकरण असफल।',
      forgotPassword: 'पासवर्ड भूल गए?',
      termsOfUse: 'उपयोग की शर्तें',
      privacyPolicy: 'गोपनीयता नीति',
      helpDesk: 'सहायता डेस्क',
      contact: 'संपर्क',
      authenticating: 'प्रमाणीकरण हो रहा है...',
      loginSuccess: 'लॉगिन सफल! रीडायरेक्ट हो रहा है...',
      connectionError: 'कनेक्शन त्रुटि। कृपया सुनिश्चित करें कि सर्वर चल रहा है।',
      loggedIn: 'लॉगिन है',
      loggedInAs: 'के रूप में लॉगिन',
      connecting: 'कनेक्ट हो रहा है...',
      connected: 'कनेक्टेड',
      loading: 'लोड हो रहा है...',
      never: 'कभी नहीं',
      open: 'खुला',
      close: 'बंद करें',
      closed: 'बंद',
      activate: 'सक्रिय करें',
      deactivate: 'निष्क्रिय करें',
      turnOn: 'चालू करें',
      turnOff: 'बंद करें',
      normal: 'सामान्य',
      alert: 'अलर्ट',
      noFix: 'कोई फिक्स नहीं',
      footer: '© 2024 भारत सरकार | आईटी विभाग द्वारा संचालित',
      viewFullProfile: 'पूरी प्रोफ़ाइल देखें',
      deviceControlPanel: 'डिवाइस नियंत्रण पैनल',
      langEnglishDefault: 'अंग्रेज़ी (डिफ़ॉल्ट)',
      langHindi: 'हिन्दी',
      langTamil: 'तमिल',
      langOtherRegional: 'अन्य क्षेत्रीय भाषा',

      // Demo site/location names (dashboard tables + map)
      siteCauveryRiverbedSiteA: 'कावेरी नदी तल - साइट A',
      siteBhavaniJunction: 'भवानी जंक्शन',
      siteKollidamBranch: 'कोल्लिडम शाखा',
      siteVaigaiRiver: 'वैगई नदी',
      sitePalarRiver: 'पालार नदी',
      siteNoyyalRiver: 'नोय्यल नदी',
      sitePennaiyarCrossing: 'पेन्नैयार क्रॉसिंग',
      siteAmaravathiDam: 'अमरावती बाँध',
      siteVaigaiRiverPoint1: 'वैगई नदी - बिंदु 1',
      siteNoyyalRiverCheckpoint: 'नोय्यल नदी चेकपॉइंट',
      sitePalarRiverSiteB: 'पालार नदी - साइट B',
      siteAmaravathiDamZone: 'अमरावती बाँध क्षेत्र',

      // Demo durations
      duration45mins: '45 मिनट',
      duration2h30m: '2 घं 30 मि',
      duration1h15m: '1 घं 15 मि',
      tollgate: 'टोलगेट',
      emergencyLight: 'आपातकालीन लाइट',
      alarm: 'अलार्म',
      power: 'पावर',
      lastUpdated: 'अंतिम अपडेट:',
      lastTriggered: 'अंतिम ट्रिगर:',
      lightOnOff: 'लाइट चालू/बंद करें',
      alarmActivate: 'अलार्म चालू/बंद करें',
      confirm: 'पुष्टि करें',
      cancel: 'रद्द करें',
      clearAll: 'सभी हटाएँ',
      alertsNotifications: 'अलर्ट और सूचनाएँ',
      noAlerts: 'इस समय कोई अलर्ट नहीं',
      dismiss: 'हटाएँ',
      soundOff: 'साउंड ऑफ',
      statusRunning: 'चल रहा',
      statusIdle: 'निष्क्रिय',
      statusOn: 'चालू',
      statusOff: 'बंद',
      statusActive: 'सक्रिय',
      statusInactive: 'निष्क्रिय',
      cameraFeed: 'कैमरा फ़ीड',
      liveFeedNotAvailable: 'लाइव फ़ीड उपलब्ध नहीं',
      hardwareIntegrationPending: 'हार्डवेयर एकीकरण लंबित',

      // Common labels used across dashboard popups
      normal: 'सामान्य',
      alert: 'अलर्ट',
      lastChecked: 'अंतिम जांच',
      coords: 'निर्देशांक',

      // History statuses (case status)
      caseActive: 'सक्रिय',
      caseInvestigating: 'जांच जारी',

      // History event types
      eventTheftDetected: 'चोरी का पता चला',
      eventNightMovement: 'रात में गतिविधि',
      eventSensorTriggered: 'सेंसर ट्रिगर',
      eventManualOverride: 'मैनुअल ओवरराइड',
      eventVehicleDetected: 'वाहन का पता चला',
      eventAlertCleared: 'अलर्ट हटाया गया',
      eventRoutineCheck: 'नियमित जांच',
      eventBarrierActivated: 'बैरियर सक्रिय',
      eventSystemTest: 'सिस्टम टेस्ट',
      eventSirenActivated: 'सायरन सक्रिय',
      eventNightPatrol: 'रात्रि गश्त',

      // History device labels
      deviceMotionSensor: 'मोशन सेंसर',
      deviceIrCamera: 'IR कैमरा',
      devicePerimeterSensor: 'परिधि सेंसर',
      deviceBarrierGate: 'बैरियर गेट',
      deviceAnprCamera: 'ANPR कैमरा',
      deviceSystem: 'सिस्टम',
      deviceAllSensors: 'सभी सेंसर',
      deviceAllDevices: 'सभी डिवाइस',
      deviceAlertSiren: 'अलर्ट सायरन',
      deviceMobileUnit: 'मोबाइल यूनिट',

      // Dashboard (map / detection / history)
      liveLocationMap: 'लाइव लोकेशन मैप',
      allDistricts: 'सभी जिले',
      allStatus: 'सभी स्थिति',
      warning: 'चेतावनी',
      detectionDetailsTiming: 'डिटेक्शन विवरण और समय',
      timeSinceLastAlert: 'अंतिम अलर्ट के बाद का समय:',
      siteName: 'साइट नाम',
      gpsCoordinates: 'जीपीएस निर्देशांक',
      detectionTime: 'डिटेक्शन समय',
      duration: 'अवधि',
      alertLevel: 'अलर्ट स्तर',
      action: 'कार्यवाही',
      respond: 'कार्रवाई करें',
      inProgress: 'प्रगति में',
      resolved: 'सुलझाया गया',
      activityLogHistory: 'गतिविधि लॉग / इतिहास',
      searchPlaceholder: 'खोजें...',
      allLevels: 'सभी स्तर',
      levelCritical: 'गंभीर',
      levelHigh: 'उच्च',
      levelMedium: 'मध्यम',
      levelLow: 'कम',
      exportCsv: 'CSV निर्यात करें',
      print: 'प्रिंट',
      dateTime: 'तिथि और समय',
      site: 'साइट',
      eventType: 'घटना प्रकार',
      deviceTriggered: 'ट्रिगर डिवाइस',
      status: 'स्थिति',
      cameraFeedsComingSoon: 'कैमरा फ़ीड (जल्द आ रहा है)',

      // District labels used in dashboard demo filters
      districtTiruchirappalli: 'तिरुचिरापल्ली',
      districtSalem: 'सेलम',
      districtErode: 'इरोड',
      districtThanjavur: 'तंजावुर',
      districtCuddalore: 'कुड्डालोर',
    },
    ta: {
      government: 'இந்திய அரசு',
      dept: 'பொதுப்பணித்துறை - சுரங்கம் மற்றும் புவியியல் பிரிவு',
      portalTitle: 'மணல் திருட்டு கண்காணிப்பு அமைப்பு',
      controlDashboard: 'கட்டுப்பாட்டு டாஷ்போர்ட்',
      loginTitle: 'உள்நுழை',
      registerTitle: 'புதிய கணக்கு பதிவு',
      navDashboard: 'டாஷ்போர்ட்',
      navDevices: 'சாதன கட்டுப்பாடுகள்',
      navMap: 'நேரடி வரைபடம்',
      navDetections: 'கண்டறிதல் விவரங்கள்',
      navHistory: 'செயல் பதிவு',
      navCameras: 'கேமரா காட்சிகள்',
      navSettings: 'அமைப்புகள்',
      navReports: 'அறிக்கைகள்',
      activeSensors: 'செயலில் உள்ள சென்சார்கள்',
      theftAlertsToday: 'இன்றைய திருட்டு எச்சரிக்கைகள்',
      motorsRunning: 'இயங்கும் மோட்டார்கள்',
      locationsMonitored: 'கண்காணிப்பு இடங்கள்',
      officerProfile: 'அதிகாரி சுயவிவரம்',
      systemOnline: 'அமைப்பு ஆன்லைன்',
      officerId: 'அதிகாரி அடையாளம்',
      fullName: 'முழுப் பெயர்',
      password: 'கடவுச்சொல்',
      confirmPassword: 'கடவுச்சொல்லை உறுதிப்படுத்தவும்',
      state: 'மாநிலம்',
      district: 'மாவட்டம்',
      language: 'மொழி',
      otpOptional: 'OTP (விருப்பம்)',
      otpPlaceholder: 'OTP உள்ளிடவும் (பெற்றிருந்தால்)',
      loginBtn: 'உள்நுழை',
      registerBtn: 'கணக்கை உருவாக்கு',
      email: 'மின்னஞ்சல்',
      phone: 'தொலைபேசி',
      alreadyHaveAccount: 'ஏற்கனவே கணக்கு உள்ளதா?',
      loginHere: 'இங்கே உள்நுழையவும்',
      dontHaveAccount: 'கணக்கு இல்லையா?',
      registerNewAccount: 'புதிய கணக்கு பதிவு',
      portalVersionHint: 'போர்டல் பதிப்பு 2.1.0 | Chrome, Firefox, Edge இல் சிறந்தது',
      uniqueIdHint: 'உங்கள் கணக்கிற்கான தனித்துவ அடையாளம்',
      back: 'மீண்டு',
      logout: 'வெளியேறு',
      profile: 'சுயவிவரம்',
      accountDetails: 'கணக்கு விவரங்கள்',
      role: 'பங்கு',
      name: 'பெயர்',
      loginTime: 'உள்நுழைவு நேரம்',
      selectState: '-- மாநிலத்தை தேர்வு செய்யவும் --',
      selectDistrict: '-- மாவட்டத்தை தேர்வு செய்யவும் --',
      requiredFields: 'அனைத்து கட்டாய புலங்களையும் நிரப்பவும்.',
      passwordMismatch: 'கடவுச்சொற்கள் பொருந்தவில்லை.',
      passwordMinLength: 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.',
      creatingAccount: 'கணக்கு உருவாக்கப்படுகிறது...',
      registrationSuccess: 'பதிவு வெற்றி! உள்நுழை பக்கத்திற்கு மாற்றப்படுகிறது...',
      registrationFailed: 'பதிவு தோல்வி.',
      forgotPassword: 'கடவுச்சொல் மறந்துவிட்டதா?',
      termsOfUse: 'பயன்பாட்டு விதிமுறைகள்',
      privacyPolicy: 'தனியுரிமைக் கொள்கை',
      helpDesk: 'உதவி மையம்',
      contact: 'தொடர்பு',
      authenticating: 'சரிபார்க்கப்படுகிறது...',
      loginSuccess: 'உள்நுழை வெற்றி! மாற்றப்படுகிறது...',
      connectionError: 'இணைப்பு பிழை. சர்வர் இயங்குகிறது என்பதை உறுதிப்படுத்தவும்.',
      loggedIn: 'உள்நுழைந்துள்ளது',
      loggedInAs: 'ஆக உள்நுழைந்தது',
      connecting: 'இணைக்கிறது...',
      connected: 'இணைக்கப்பட்டது',
      loading: 'ஏற்றுகிறது...',
      never: 'எப்போதும் இல்லை',
      open: 'திறந்தது',
      close: 'மூடு',
      closed: 'மூடப்பட்டது',
      activate: 'இயக்கு',
      deactivate: 'நிறுத்து',
      turnOn: 'ஆன் செய்',
      turnOff: 'ஆஃப் செய்',
      normal: 'சாதாரணம்',
      alert: 'எச்சரிக்கை',
      noFix: 'சிக்னல் இல்லை',
      footer: '© 2024 இந்திய அரசு | ஐடி துறை ஆதரவு',
      viewFullProfile: 'முழு சுயவிவரம் பார்க்க',
      deviceControlPanel: 'சாதன கட்டுப்பாட்டு பலகம்',
      langEnglishDefault: 'ஆங்கிலம் (இயல்புநிலை)',
      langHindi: 'இந்தி',
      langTamil: 'தமிழ்',
      langOtherRegional: 'மற்ற பிராந்திய மொழி',

      // Demo site/location names (dashboard tables + map)
      siteCauveryRiverbedSiteA: 'காவிரி நதி படுகை - தளம் A',
      siteBhavaniJunction: 'பவானி சந்திப்பு',
      siteKollidamBranch: 'கொள்ளிடம் கிளை',
      siteVaigaiRiver: 'வைகை ஆறு',
      sitePalarRiver: 'பாலாறு',
      siteNoyyalRiver: 'நொய்யல் ஆறு',
      sitePennaiyarCrossing: 'பெண்ணையார் கடப்பு',
      siteAmaravathiDam: 'அமராவதி அணை',
      siteVaigaiRiverPoint1: 'வைகை ஆறு - இடம் 1',
      siteNoyyalRiverCheckpoint: 'நொய்யல் ஆறு சோதனைச்சாவடி',
      sitePalarRiverSiteB: 'பாலாறு - தளம் B',
      siteAmaravathiDamZone: 'அமராவதி அணை பகுதி',

      // Demo durations
      duration45mins: '45 நிமிடம்',
      duration2h30m: '2 மணி 30 நிமி',
      duration1h15m: '1 மணி 15 நிமி',
      tollgate: 'டோல்கேட்',
      emergencyLight: 'அவசர ஒளி',
      alarm: 'அலாரம்',
      power: 'பவர்',
      lastUpdated: 'கடைசி புதுப்பிப்பு:',
      lastTriggered: 'கடைசி இயக்கம்:',
      lightOnOff: 'ஒளியை ஆன்/ஆஃப் செய்யவும்',
      alarmActivate: 'அலாரத்தை ஆன்/ஆஃப் செய்யவும்',
      confirm: 'உறுதிப்படுத்தவும்',
      cancel: 'ரத்து',
      clearAll: 'அனைத்தையும் நீக்கு',
      alertsNotifications: 'எச்சரிக்கைகள் மற்றும் அறிவிப்புகள்',
      noAlerts: 'இப்போது எச்சரிக்கைகள் இல்லை',
      dismiss: 'நீக்கு',
      soundOff: 'ஒலி ஆஃப்',
      statusRunning: 'இயங்குகிறது',
      statusIdle: 'நிறுத்தம்',
      statusOn: 'ஆன்',
      statusOff: 'ஆஃப்',
      statusActive: 'செயலில்',
      statusInactive: 'செயலற்றது',
      cameraFeed: 'கேமரா காட்சி',
      liveFeedNotAvailable: 'நேரடி காட்சி இல்லை',
      hardwareIntegrationPending: 'வன்பொருள் ஒருங்கிணைப்பு நிலுவையில்',

      // Common labels used across dashboard popups
      normal: 'சாதாரணம்',
      alert: 'எச்சரிக்கை',
      lastChecked: 'கடைசி சரிபார்ப்பு',
      coords: 'ஒருங்கிணைப்புகள்',

      // History statuses (case status)
      caseActive: 'செயலில்',
      caseInvestigating: 'விசாரணையில்',

      // History event types
      eventTheftDetected: 'திருட்டு கண்டறியப்பட்டது',
      eventNightMovement: 'இரவு இயக்கம்',
      eventSensorTriggered: 'சென்சார் இயக்கப்பட்டது',
      eventManualOverride: 'கையேடு மேலெழுதல்',
      eventVehicleDetected: 'வாகனம் கண்டறியப்பட்டது',
      eventAlertCleared: 'எச்சரிக்கை நீக்கப்பட்டது',
      eventRoutineCheck: 'வழக்கமான சரிபார்ப்பு',
      eventBarrierActivated: 'தடை இயக்கப்பட்டது',
      eventSystemTest: 'அமைப்பு சோதனை',
      eventSirenActivated: 'சைரன் இயக்கப்பட்டது',
      eventNightPatrol: 'இரவு காவல்',

      // History device labels
      deviceMotionSensor: 'இயக்கம் சென்சார்',
      deviceIrCamera: 'IR கேமரா',
      devicePerimeterSensor: 'சுற்றுப்புற சென்சார்',
      deviceBarrierGate: 'தடை கேட்',
      deviceAnprCamera: 'ANPR கேமரா',
      deviceSystem: 'அமைப்பு',
      deviceAllSensors: 'அனைத்து சென்சார்கள்',
      deviceAllDevices: 'அனைத்து சாதனங்கள்',
      deviceAlertSiren: 'எச்சரிக்கை சைரன்',
      deviceMobileUnit: 'மொபைல் அலகு',

      // Dashboard (map / detection / history)
      liveLocationMap: 'நேரடி இட வரைபடம்',
      allDistricts: 'அனைத்து மாவட்டங்கள்',
      allStatus: 'அனைத்து நிலைகள்',
      warning: 'எச்சரிக்கை',
      detectionDetailsTiming: 'கண்டறிதல் விவரங்கள் & நேரம்',
      timeSinceLastAlert: 'கடைசி எச்சரிக்கைக்குப் பிந்தைய நேரம்:',
      siteName: 'இடத்தின் பெயர்',
      gpsCoordinates: 'GPS ஒருங்கிணைப்புகள்',
      detectionTime: 'கண்டறிதல் நேரம்',
      duration: 'கால அளவு',
      alertLevel: 'எச்சரிக்கை நிலை',
      action: 'நடவடிக்கை',
      respond: 'நடவடிக்கை எடு',
      inProgress: 'நடைபெற்று வருகிறது',
      resolved: 'தீர்வு செய்யப்பட்டது',
      activityLogHistory: 'செயல் பதிவு / வரலாறு',
      searchPlaceholder: 'தேடல்...',
      allLevels: 'அனைத்து நிலைகள்',
      levelCritical: 'மிக மோசம்',
      levelHigh: 'உயர்',
      levelMedium: 'மிதமான',
      levelLow: 'குறைவு',
      exportCsv: 'CSV ஏற்றுமதி',
      print: 'அச்சிடு',
      dateTime: 'தேதி & நேரம்',
      site: 'இடம்',
      eventType: 'நிகழ்வு வகை',
      deviceTriggered: 'இயக்கப்பட்ட சாதனம்',
      status: 'நிலை',
      cameraFeedsComingSoon: 'கேமரா காட்சிகள் (விரைவில்)',

      // District labels used in dashboard demo filters
      districtTiruchirappalli: 'திருச்சிராப்பள்ளி',
      districtSalem: 'சேலம்',
      districtErode: 'ஈரோடு',
      districtThanjavur: 'தஞ்சாவூர்',
      districtCuddalore: 'கடலூர்',
    }
  };

  const getLang = () => normalizeLang(localStorage.getItem(STORAGE_LANG) || 'en');
  const setLang = (lang) => localStorage.setItem(STORAGE_LANG, lang);
  const t = (key) => {
    const lang = getLang();
    return (translations[lang] && translations[lang][key]) || translations.en[key] || key;
  };

  const getState = () => localStorage.getItem(STORAGE_STATE) || '';
  const setState = (stateCode) => localStorage.setItem(STORAGE_STATE, stateCode);
  const getDistrict = () => localStorage.getItem(STORAGE_DISTRICT) || '';
  const setDistrict = (district) => localStorage.setItem(STORAGE_DISTRICT, district);

  const STATES = [
    { code: 'TN', key: { en: 'Tamil Nadu', hi: 'तमिलनाडु', ta: 'தமிழ்நாடு' } },
    { code: 'KA', key: { en: 'Karnataka', hi: 'कर्नाटक', ta: 'கர்நாடகா' } },
    { code: 'KL', key: { en: 'Kerala', hi: 'केरल', ta: 'கேரளா' } },
    { code: 'AP', key: { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश', ta: 'ஆந்திரப் பிரதேசம்' } },
    { code: 'TS', key: { en: 'Telangana', hi: 'तेलंगाना', ta: 'தெலுங்கானா' } },
    { code: 'MH', key: { en: 'Maharashtra', hi: 'महाराष्ट्र', ta: 'மஹாராஷ்டிரா' } },
    { code: 'DL', key: { en: 'Delhi', hi: 'दिल्ली', ta: 'டெல்லி' } },
    { code: 'WB', key: { en: 'West Bengal', hi: 'पश्चिम बंगाल', ta: 'மேற்கு வங்காளம்' } },
    { code: 'UP', key: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', ta: 'உத்தரப் பிரதேசம்' } },
    { code: 'OT', key: { en: 'Other', hi: 'अन्य', ta: 'மற்றது' } },
  ];

  const DISTRICTS_TN = [
    { en: 'Chennai', hi: 'चेन्नई', ta: 'சென்னை' },
    { en: 'Coimbatore', hi: 'कोयंबटूर', ta: 'கோயம்புத்தூர்' },
    { en: 'Madurai', hi: 'मदुरै', ta: 'மதுரை' },
    { en: 'Tiruchirappalli', hi: 'तिरुचिरापल्ली', ta: 'திருச்சிராப்பள்ளி' },
    { en: 'Salem', hi: 'सेलम', ta: 'சேலம்' },
    { en: 'Tirunelveli', hi: 'तिरुनेलवेली', ta: 'திருநெல்வேலி' },
    { en: 'Erode', hi: 'इरोड', ta: 'ஈரோடு' },
    { en: 'Vellore', hi: 'वेल्लोर', ta: 'வேலூர்' },
    { en: 'Thanjavur', hi: 'तंजावुर', ta: 'தஞ்சாவூர்' },
    { en: 'Dindigul', hi: 'डिंडीगुल', ta: 'திண்டுக்கல்' },
  ];

  // Districts for other supported states.
  // Note: For most entries we provide English names only; pickLangLabel() will
  // fall back to .en for Hindi/Tamil if localized labels aren't provided.
  const DISTRICTS_BY_STATE = {
    TN: DISTRICTS_TN,

    KA: [
      { en: 'Bagalkot' }, { en: 'Ballari (Bellary)' }, { en: 'Belagavi (Belgaum)' }, { en: 'Bengaluru Rural' },
      { en: 'Bengaluru Urban' }, { en: 'Bidar' }, { en: 'Chamarajanagar' }, { en: 'Chikkaballapur' },
      { en: 'Chikkamagaluru' }, { en: 'Chitradurga' }, { en: 'Dakshina Kannada' }, { en: 'Davanagere' },
      { en: 'Dharwad' }, { en: 'Gadag' }, { en: 'Hassan' }, { en: 'Haveri' }, { en: 'Kalaburagi (Gulbarga)' },
      { en: 'Kodagu (Coorg)' }, { en: 'Kolar' }, { en: 'Koppal' }, { en: 'Mandya' }, { en: 'Mysuru (Mysore)' },
      { en: 'Raichur' }, { en: 'Ramanagara' }, { en: 'Shivamogga (Shimoga)' }, { en: 'Tumakuru (Tumkur)' },
      { en: 'Udupi' }, { en: 'Uttara Kannada (Karwar)' }, { en: 'Vijayapura (Bijapur)' }, { en: 'Yadgir' },
    ],

    KL: [
      { en: 'Alappuzha' }, { en: 'Ernakulam' }, { en: 'Idukki' }, { en: 'Kannur' }, { en: 'Kasaragod' },
      { en: 'Kollam' }, { en: 'Kottayam' }, { en: 'Kozhikode' }, { en: 'Malappuram' }, { en: 'Palakkad' },
      { en: 'Pathanamthitta' }, { en: 'Thiruvananthapuram' }, { en: 'Thrissur' }, { en: 'Wayanad' },
    ],

    AP: [
      { en: 'Alluri Sitarama Raju' }, { en: 'Anakapalli' }, { en: 'Anantapur' }, { en: 'Annamayya' },
      { en: 'Bapatla' }, { en: 'Chittoor' }, { en: 'Dr. B.R. Ambedkar Konaseema' }, { en: 'East Godavari' },
      { en: 'Eluru' }, { en: 'Guntur' }, { en: 'Kakinada' }, { en: 'Krishna' }, { en: 'Kurnool' },
      { en: 'Nandyal' }, { en: 'NTR' }, { en: 'Palnadu' }, { en: 'Parvathipuram Manyam' }, { en: 'Prakasam' },
      { en: 'SPSR Nellore' }, { en: 'Sri Sathya Sai' }, { en: 'Srikakulam' }, { en: 'Tirupati' },
      { en: 'Visakhapatnam' }, { en: 'Vizianagaram' }, { en: 'West Godavari' }, { en: 'YSR (Kadapa)' },
    ],

    TS: [
      { en: 'Adilabad' }, { en: 'Bhadradri Kothagudem' }, { en: 'Hanumakonda' }, { en: 'Hyderabad' },
      { en: 'Jagtial' }, { en: 'Jangaon' }, { en: 'Jayashankar Bhupalpally' }, { en: 'Jogulamba Gadwal' },
      { en: 'Kamareddy' }, { en: 'Karimnagar' }, { en: 'Khammam' }, { en: 'Kumuram Bheem Asifabad' },
      { en: 'Mahabubabad' }, { en: 'Mahabubnagar' }, { en: 'Mancherial' }, { en: 'Medak' },
      { en: 'Medchal–Malkajgiri' }, { en: 'Mulugu' }, { en: 'Nagarkurnool' }, { en: 'Nalgonda' },
      { en: 'Narayanpet' }, { en: 'Nirmal' }, { en: 'Nizamabad' }, { en: 'Peddapalli' },
      { en: 'Rajanna Sircilla' }, { en: 'Rangareddy' }, { en: 'Sangareddy' }, { en: 'Siddipet' },
      { en: 'Suryapet' }, { en: 'Vikarabad' }, { en: 'Wanaparthy' }, { en: 'Warangal' },
      { en: 'Yadadri Bhuvanagiri' },
    ],

    MH: [
      { en: 'Ahmednagar' }, { en: 'Akola' }, { en: 'Amravati' }, { en: 'Aurangabad' }, { en: 'Beed' },
      { en: 'Bhandara' }, { en: 'Buldhana' }, { en: 'Chandrapur' }, { en: 'Dhule' }, { en: 'Gadchiroli' },
      { en: 'Gondia' }, { en: 'Hingoli' }, { en: 'Jalgaon' }, { en: 'Jalna' }, { en: 'Kolhapur' },
      { en: 'Latur' }, { en: 'Mumbai City' }, { en: 'Mumbai Suburban' }, { en: 'Nagpur' }, { en: 'Nanded' },
      { en: 'Nandurbar' }, { en: 'Nashik' }, { en: 'Osmanabad' }, { en: 'Palghar' }, { en: 'Parbhani' },
      { en: 'Pune' }, { en: 'Raigad' }, { en: 'Ratnagiri' }, { en: 'Sangli' }, { en: 'Satara' },
      { en: 'Sindhudurg' }, { en: 'Solapur' }, { en: 'Thane' }, { en: 'Wardha' }, { en: 'Washim' },
      { en: 'Yavatmal' },
    ],

    DL: [
      { en: 'Central Delhi', hi: 'मध्य दिल्ली', ta: 'மத்திய டெல்லி' },
      { en: 'East Delhi', hi: 'पूर्वी दिल्ली', ta: 'கிழக்கு டெல்லி' },
      { en: 'New Delhi', hi: 'नई दिल्ली', ta: 'புது டெல்லி' },
      { en: 'North Delhi', hi: 'उत्तरी दिल्ली', ta: 'வட டெல்லி' },
      { en: 'North East Delhi', hi: 'उत्तर-पूर्व दिल्ली', ta: 'வடகிழக்கு டெல்லி' },
      { en: 'North West Delhi', hi: 'उत्तर-पश्चिम दिल्ली', ta: 'வடமேற்கு டெல்லி' },
      { en: 'Shahdara', hi: 'शाहदरा', ta: 'ஷாஹ்தரா' },
      { en: 'South Delhi', hi: 'दक्षिण दिल्ली', ta: 'தென் டெல்லி' },
      { en: 'South East Delhi', hi: 'दक्षिण-पूर्व दिल्ली', ta: 'தென்கிழக்கு டெல்லி' },
      { en: 'South West Delhi', hi: 'दक्षिण-पश्चिम दिल्ली', ta: 'தென்மேற்கு டெல்லி' },
      { en: 'West Delhi', hi: 'पश्चिम दिल्ली', ta: 'மேற்கு டெல்லி' },
    ],

    WB: [
      { en: 'Alipurduar' }, { en: 'Bankura' }, { en: 'Birbhum' }, { en: 'Cooch Behar' }, { en: 'Dakshin Dinajpur' },
      { en: 'Darjeeling' }, { en: 'Hooghly' }, { en: 'Howrah' }, { en: 'Jalpaiguri' }, { en: 'Jhargram' },
      { en: 'Kalimpong' }, { en: 'Kolkata' }, { en: 'Malda' }, { en: 'Murshidabad' }, { en: 'Nadia' },
      { en: 'North 24 Parganas' }, { en: 'Paschim Bardhaman' }, { en: 'Paschim Medinipur' },
      { en: 'Purba Bardhaman' }, { en: 'Purba Medinipur' }, { en: 'Purulia' }, { en: 'South 24 Parganas' },
      { en: 'Uttar Dinajpur' },
    ],

    UP: [
      { en: 'Agra' }, { en: 'Aligarh' }, { en: 'Ambedkar Nagar' }, { en: 'Amethi' }, { en: 'Amroha' },
      { en: 'Auraiya' }, { en: 'Ayodhya' }, { en: 'Azamgarh' }, { en: 'Baghpat' }, { en: 'Bahraich' },
      { en: 'Ballia' }, { en: 'Balrampur' }, { en: 'Banda' }, { en: 'Barabanki' }, { en: 'Bareilly' },
      { en: 'Basti' }, { en: 'Bhadohi (Sant Ravidas Nagar)' }, { en: 'Bijnor' }, { en: 'Budaun' },
      { en: 'Bulandshahr' }, { en: 'Chandauli' }, { en: 'Chitrakoot' }, { en: 'Deoria' }, { en: 'Etah' },
      { en: 'Etawah' }, { en: 'Farrukhabad' }, { en: 'Fatehpur' }, { en: 'Firozabad' }, { en: 'Gautam Buddha Nagar' },
      { en: 'Ghaziabad' }, { en: 'Ghazipur' }, { en: 'Gonda' }, { en: 'Gorakhpur' }, { en: 'Hamirpur' },
      { en: 'Hapur' }, { en: 'Hardoi' }, { en: 'Hathras' }, { en: 'Jalaun' }, { en: 'Jaunpur' },
      { en: 'Jhansi' }, { en: 'Kannauj' }, { en: 'Kanpur Dehat' }, { en: 'Kanpur Nagar' }, { en: 'Kasganj' },
      { en: 'Kaushambi' }, { en: 'Kushinagar' }, { en: 'Lakhimpur Kheri' }, { en: 'Lalitpur' },
      { en: 'Lucknow' }, { en: 'Maharajganj' }, { en: 'Mahoba' }, { en: 'Mainpuri' }, { en: 'Mathura' },
      { en: 'Mau' }, { en: 'Meerut' }, { en: 'Mirzapur' }, { en: 'Moradabad' }, { en: 'Muzaffarnagar' },
      { en: 'Pilibhit' }, { en: 'Pratapgarh' }, { en: 'Prayagraj' }, { en: 'Raebareli' }, { en: 'Rampur' },
      { en: 'Saharanpur' }, { en: 'Sambhal' }, { en: 'Sant Kabir Nagar' }, { en: 'Shahjahanpur' },
      { en: 'Shamli' }, { en: 'Shrawasti' }, { en: 'Siddharthnagar' }, { en: 'Sitapur' }, { en: 'Sonbhadra' },
      { en: 'Sultanpur' }, { en: 'Unnao' }, { en: 'Varanasi' },
    ],
  };

  const pickLangLabel = (obj) => {
    const lang = getLang();
    return obj[lang] || obj.en;
  };

  const getStateLabel = (stateCode) => {
    if (!stateCode) return '';
    const stateObj = STATES.find(s => s.code === stateCode);
    return stateObj ? pickLangLabel(stateObj.key) : stateCode;
  };

  const getDistrictLabel = (stateCode, districtEn) => {
    const districtValue = (districtEn || '').toString();
    if (!districtValue) return '';

    const list = stateCode && DISTRICTS_BY_STATE[stateCode] ? DISTRICTS_BY_STATE[stateCode] : [];
    const match = list.find(d => (d.en || '').toString() === districtValue);
    if (match) return pickLangLabel(match);

    // Fallback: show stored string
    return districtValue;
  };

  const initLanguageSelect = () => {
    const select = document.getElementById('language');
    if (!select) return;

    const rawSaved = localStorage.getItem(STORAGE_LANG) || 'en';
    select.value = rawSaved;

    const setDocLang = () => {
      const normalized = normalizeLang(select.value);
      document.documentElement.lang = normalized;
    };

    setDocLang();

    select.addEventListener('change', () => {
      setLang(select.value);
      setDocLang();
      // Simple approach: reload to re-apply all translated strings consistently
      window.location.reload();
    });
  };

  const initLocationSelects = () => {
    const stateSelect = document.getElementById('state');
    const districtSelect = document.getElementById('district');
    if (!stateSelect || !districtSelect) return;

    const savedState = getState();

    stateSelect.innerHTML = '';
    const optStatePlaceholder = document.createElement('option');
    optStatePlaceholder.value = '';
    optStatePlaceholder.textContent = t('selectState');
    stateSelect.appendChild(optStatePlaceholder);

    for (const s of STATES) {
      const opt = document.createElement('option');
      opt.value = s.code;
      opt.textContent = pickLangLabel(s.key);
      stateSelect.appendChild(opt);
    }

    if (savedState) stateSelect.value = savedState;

    const populateDistricts = () => {
      const state = stateSelect.value;
      districtSelect.innerHTML = '';

      const optDistPlaceholder = document.createElement('option');
      optDistPlaceholder.value = '';
      optDistPlaceholder.textContent = t('selectDistrict');
      districtSelect.appendChild(optDistPlaceholder);

      const list = (state && DISTRICTS_BY_STATE[state])
        ? DISTRICTS_BY_STATE[state]
        : (state ? [{ en: 'Other', hi: 'अन्य', ta: 'மற்றது' }] : []);

      for (const d of list) {
        const opt = document.createElement('option');
        opt.value = d.en;
        opt.textContent = pickLangLabel(d);
        districtSelect.appendChild(opt);
      }

      // restore currently stored district (if it exists in list)
      const storedDistrict = getDistrict();
      if (storedDistrict) {
        const exists = [...districtSelect.options].some(o => o.value === storedDistrict);
        if (exists) districtSelect.value = storedDistrict;
      }
    };

    populateDistricts();

    stateSelect.addEventListener('change', () => {
      setState(stateSelect.value);
      setDistrict('');
      populateDistricts();
    });

    districtSelect.addEventListener('change', () => {
      setDistrict(districtSelect.value);
    });
  };

  const applyI18n = (root = document) => {
    const lang = getLang();
    document.documentElement.lang = lang;

    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });

    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', t(key));
    });

    root.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      el.innerHTML = t(key);
    });

    initLocationSelects();
  };

  // Expose a tiny API for app.js / other scripts
  window.SandTheftI18n = {
    getLang,
    setLang,
    t,
    applyI18n,
    getState,
    getDistrict,
    getStateLabel,
    getDistrictLabel,
  };

  document.addEventListener('DOMContentLoaded', () => {
    initLanguageSelect();
    applyI18n();
  });
})();
