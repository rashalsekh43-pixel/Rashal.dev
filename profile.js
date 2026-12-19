(() => {
  const grid = document.getElementById('postGrid');
  const viewer = document.getElementById('postViewer');
  const photo = document.getElementById('postImage');
  const caption = document.getElementById('postCaption');
  const work = [...document.querySelectorAll('#work a')];
  const posts = [
    {src: 'images/portrait.webp', alt: 'Black and white portrait of Rashal Sekh', caption: 'Rashal Sekh'},
    ...work.map(link => {
      const name = link.textContent.trim().replace(/^\d+\s+/, '');
      return {src: link.querySelector('img').src, alt: name + ' website', caption: name, href: link.hash};
    })
  ];
  document.getElementById('totalPosts').textContent = posts.length;
  document.getElementById('totalWork').textContent = work.length;
  document.getElementById('totalTracks').textContent = document.querySelectorAll('.retro-track').length;

  document.getElementById('profileTracks').onclick = () => {
    document.getElementById('vibeBtn').click();
    document.getElementById('localBtn').click();
  };

  let index = 0;
  function show(next) {
    index = (next + posts.length) % posts.length;
    const post = posts[index];
    photo.src = post.src;
    photo.alt = post.alt;
    document.getElementById('pageNumber').textContent = (index + 1) + ' / ' + posts.length;
    caption.textContent = post.caption;
    if (post.href) {
      const link = document.createElement('a');
      link.href = post.href;
      link.textContent = post.caption + ' · View project';
      caption.replaceChildren(link);
    }
    if (!viewer.open) viewer.showModal();
  }

  posts.forEach((post, i) => {
    const button = document.createElement('button');
    const thumbnail = new Image();
    thumbnail.alt = post.alt;
    thumbnail.loading = 'lazy';
    thumbnail.src = post.src;
    button.append(thumbnail);
    button.onclick = () => show(i);
    grid.append(button);
  });

  document.getElementById('exitPost').onclick = () => viewer.close();
  document.getElementById('prevPost').onclick = () => show(index - 1);
  document.getElementById('nextPost').onclick = () => show(index + 1);
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });

  let start;
  photo.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    photo.setPointerCapture(event.pointerId);
    start = event.clientX;
  });
  photo.draggable = false;
  photo.addEventListener('pointercancel', () => { start = undefined; });
  photo.addEventListener('pointerup', event => {
    if (!event.isPrimary || start === undefined) return;
    const distance = event.clientX - start;
    if (Math.abs(distance) > 45) show(index + (distance < 0 ? 1 : -1));
    start = undefined;
  });
})();
