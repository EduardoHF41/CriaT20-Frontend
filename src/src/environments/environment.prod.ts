export const environment = {
  production: true,

  // URL do backend no Render. Ajuste se o nome do serviço for diferente.
  apiUrl: 'https://criat20-backend.onrender.com/api',

  // ── Cloudinary — upload não-assinado direto do navegador ───────
  // Apenas valores públicos. NUNCA coloque o API Secret aqui.
  cloudinary: {
    cloudName:    'dks1xafsr',
    uploadPreset: 'Icons_storage', // preset unsigned
  },
};
