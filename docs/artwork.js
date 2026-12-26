let dirty = true;
// The three opening images are preloaded in the HTML. Let the rest share two
// background slots. A guest jumping via the menu never waits behind the queue.
const artwork = (() => {
  const compact = matchMedia('(max-width: 600px)').matches;
  const jobs = new Map();
  function add(id, node = new Image(), hero = false) {
    node.decoding = 'async';
    const file = 'art/' + id + (compact && hero ? '-small' : '') + '.webp';
    jobs.set(id, {node, file, retries:0});
    return node;
  }
  function load(id, priority = 'high') {
    const task = jobs.get(id);
    if (!task) return;
    const {node, file} = task;
    if (task.failed && priority === 'high' && Date.now() > task.retryAt) {
      task.pending = null;
      task.failed = false;
    }
    if (task.pending) {
      if (priority === 'high' && !node.complete) node.fetchPriority = priority;
      return task.pending;
    }
    node.fetchPriority = priority;
    task.pending = new Promise(resolve => {
      node.onload = async () => {
        if (node.decode) {
          try { await node.decode(); } catch { /* A decoded image may already be available. */ }
        }
        node.onload = node.onerror = null;
        if (node.isConnected) node.classList.add('loaded');
        dirty = true;
        resolve();
      };
      node.onerror = () => {
        node.onload = node.onerror = null;
        resolve();
        if (task.retries++ === 0) {
          setTimeout(() => {task.pending = null; load(id, priority)}, 900);
        } else if (file.endsWith('-small.webp')) {
          // Keep the scene available if only the compact copy is unavailable.
          task.file = 'art/'+id+'.webp';
          task.pending = null;
          load(id,priority);
        } else {
          task.failed = true;
          task.retryAt = Date.now()+5000;
        }
      };
      node.src = file;
    });
    return task.pending;
  }
  window.addEventListener('online', () => {
    for (const [id,task] of jobs) if (task.failed) {
      task.failed = false;
      task.pending = null;
      load(id, 'low');
    }
  });
  const opening = ['auto','delhi','vine'];
  const canvas = {};
  for (const id of opening) canvas[id] = add(id, new Image(), true);
  for (const id of ['cp','lawn','entrance','band']) canvas[id] = add(id);
  const ready = Promise.all(opening.map(id => load(id)));
  const snaps = WEDDING.story.map((_,i) => 'snap'+i);
  const covers = WEDDING.events.map(e => e.cover);
  const queue = ['cp',...snaps,'envelope',...covers,'postcard','lawn','entrance','band'];
  function start() {
    for (const img of document.querySelectorAll('img[data-art]')) add(img.dataset.art, img);
    let next = 0;
    async function worker() {
      while (next < queue.length) {
        const id = queue[next++];
        if (jobs.get(id).pending) continue;
        await load(id, 'low');
      }
    }
    // A single stalled transfer must not block the rest of the invitation.
    let started=false;
    const startQueue=() => {
      if(started)return;
      started=true;
      requestAnimationFrame(() => {
        worker();
        if (!navigator.connection?.saveData) worker();
      });
    };
    const delay=setTimeout(startQueue,3500);
    ready.then(() => {clearTimeout(delay);startQueue()});
  }
  // Warm the incoming scene as soon as the previous one starts moving.
  let region = '';
  function near(p) {
    const key = p < .02 ? 'opening' : p < 1.5 ? 'cp' : p < 4.1 ? 'album' :
      p < 5.85 ? 'letter' : p < 8.7 ? Math.round(trackAt(p)) :
      p < 10.1 ? 'postcard' : 'gate';
    if (key === region) return;
    region = key;
    if (key === 'opening') return;
    if (key === 'cp') load('cp');
    else if (key === 'album') {
      load('cp');
      for (const id of snaps) load(id);
    } else if (key === 'letter') { load('envelope'); load(covers[0]); }
    else if (key === 'postcard') { load('postcard'); load('entrance'); load('lawn'); }
    else if (key === 'gate') { load('lawn'); load('entrance'); load('band'); }
    else {
      load(covers[key]);
      load(covers[key+1] || 'postcard', 'low');
      if (key) load(covers[key-1], 'low');
    }
  }
  return {canvas,add,start,near,load};
})();
