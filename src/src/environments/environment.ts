export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',

  // ── Cloudinary — upload não-assinado direto do navegador ───────
  // Apenas valores públicos. NUNCA coloque o API Secret aqui.
  cloudinary: {
    cloudName:    'dks1xafsr',
    uploadPreset: 'Icons_storage', // preset unsigned
  },
};
