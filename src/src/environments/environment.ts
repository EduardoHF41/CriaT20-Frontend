export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',

  // ── Firebase — substitua pelos valores do seu projeto ──────────
  // Firebase Console → Project Settings → Your apps → SDK setup
  firebase: {
    apiKey:            'SUA_API_KEY',
    authDomain:        'SEU_PROJETO.firebaseapp.com',
    projectId:         'SEU_PROJETO',
    storageBucket:     'SEU_PROJETO.appspot.com',
    messagingSenderId: 'SEU_SENDER_ID',
    appId:             'SEU_APP_ID',
  },
};
