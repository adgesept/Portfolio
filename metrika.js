(() => {
  const counterId = 112100599;
  const tagUrl = "https://mc.yandex.ru/metrika/tag.js?id=" + counterId;
  window.ym ||= function () {
    (window.ym.a ||= []).push(arguments);
  };
  window.ym.l = Date.now();

  if (![...document.scripts].some(script => script.src === tagUrl)) {
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = tagUrl;
    document.head.append(tag);
  }

  window.ym(counterId, "init", {
    ssr: true,
    webvisor: true,
    clickmap: true,
    ecommerce: "dataLayer",
    referrer: document.referrer,
    url: location.href,
    accurateTrackBounce: true,
    trackLinks: true,
  });
})();
