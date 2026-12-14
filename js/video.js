/* Turns a YouTube / Vimeo link into an embeddable player URL (+ thumbnail). Shared by blog & Blog Manager. */
window.videoInfo = function (url) {
  url = String(url || '').trim();
  if (!url) return null;
  var m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) {
    return {
      embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0',
      thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg',
      watch: 'https://www.youtube.com/watch?v=' + m[1]
    };
  }
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) {
    return { embed: 'https://player.vimeo.com/video/' + m[1], thumb: '', watch: 'https://vimeo.com/' + m[1] };
  }
  return null;
};

window.videoIframe = function (info, title) {
  var t = String(title || 'Video').replace(/"/g, '&quot;');
  return '<iframe src="' + info.embed + '" title="' + t + '" loading="lazy" ' +
    'allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
    'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
};
