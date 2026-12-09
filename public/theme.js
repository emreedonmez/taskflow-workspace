try {
  const settings = JSON.parse(localStorage.getItem('taskflow-workspace:v1'))?.settings;
  if (settings) {
    document.documentElement.dataset.theme =
      settings.theme === 'dark' || settings.theme === 'light' ? settings.theme : 'system';
    document.documentElement.lang = settings.language === 'en' ? 'en' : 'tr';
  }
} catch {
  // The application adapter reports unreadable storage after startup.
}
