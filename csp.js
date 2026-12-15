const policies = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    "'unsafe-eval'",
    'https://maps.googleapis.com',
    'https://w.soundcloud.com',
    'https://widget.mixcloud.com',
    'https://www.mixcloud.com',
  ],
  'script-src-elem': [
    "'self'",
    "'unsafe-inline'",
    'https://maps.googleapis.com',
    'https://w.soundcloud.com',
    'https://widget.mixcloud.com',
    'https://www.mixcloud.com',
  ],
  'child-src': ["'self'"],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'img-src': [
    "'self'",
    'https://raw.githubusercontent.com',
    'https://*.sndcdn.com',
    'https://*.mixcloud.com',
    'https://thumbnailer.mixcloud.com',
  ],
  'font-src': ["'self'"],
  'frame-src': [
    "'self'",
    'https://sibforms.com',
    'https://*.sibforms.com',
    'https://my.brevo.com',
    'https://*.brevo.com',
    'https://w.soundcloud.com',
    'https://www.mixcloud.com',
    'https://app.mixcloud.com',
    'https://player-widget.mixcloud.com',
  ],
  'media-src': ["'self'", 'https:', 'blob:'],
  'connect-src': [
    "'self'",
    'https://maps.googleapis.com',
    'https://w.soundcloud.com',
    'https://api.soundcloud.com',
    'https://*.sndcdn.com',
    'https://widget.mixcloud.com',
    'https://www.mixcloud.com',
    'https://app.mixcloud.com',
    'https://player-widget.mixcloud.com',
    'https://api.mixcloud.com',
    'https://thumbnailer.mixcloud.com',
  ],
};

module.exports = Object.entries(policies)
  .map(([key, value]) => {
    if (Array.isArray(value)) {
      return `${key} ${value.join(' ')}`;
    }
    return '';
  })
  .join('; ');
