// A session lives in one tab. No reconnect loop, persistent keys or send queue.
let socket, token, report;
let opening, receipt, pending;

function clearReceipt() {
  clearTimeout(receipt);
  pending = undefined;
}

function detach() {
  const previous = socket;
  socket = undefined;
  clearTimeout(opening);
  clearReceipt();
  previous?.close();
}

function interrupted() {
  detach();
  report(JSON.stringify({ op: token ? 'offline' : 'unavailable' }));
}

export function watchConnection(callback) {
  report = callback;
  window.addEventListener('offline', () => {
    if (socket) interrupted();
  });
  window.addEventListener('pagehide', () => {
    leave();
    report('{"op":"reset"}');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && camera) {
      stopCamera();
      report('{"op":"camera_off"}');
    }
  });
}

export function connect(command) {
  detach();
  try {
    const url = new URL('/session', location.href);
    if (url.protocol === 'https:') url.protocol = 'wss:';
    else if (url.protocol === 'http:' && url.hostname === '127.0.0.1') url.protocol = 'ws:';
    else return interrupted();
    const current = (socket = new WebSocket(url));
    opening = setTimeout(interrupted, 10000);
    current.onopen = () => {
      if (socket === current) send(command || JSON.stringify({ op: 'resume', token }));
    };
    current.onmessage = ({ data }) => {
      if (socket !== current) return;
      clearTimeout(opening);
      try {
        const message = JSON.parse(data);
        if (message.op === 'lost' || (['ack', 'failed'].includes(message.op) && message.seq === pending)) {
          clearReceipt();
        }
        if (message.token) {
          token = message.token;
          delete message.token;
        }
        if (['invalid', 'ended', 'expired'].includes(message.op)) {
          token = undefined;
          detach();
        }
        report(JSON.stringify(message));
      } catch {
        interrupted();
      }
    };
    current.onclose = () => {
      if (socket === current) interrupted();
    };
  } catch {
    interrupted();
  }
}

export function send(command) {
  if (socket?.readyState === WebSocket.OPEN) {
    try {
      socket.send(command);
      const message = JSON.parse(command);
      if (message.op === 'ack') {
        // Rust only acknowledges accepted frames. A new turn or withdrawal
        // supersedes any reply still waiting for its own receipt.
        clearReceipt();
      } else if (message.op === 'send') {
        // A missing receipt makes delivery uncertain. Never retry on a timer.
        pending = message.frame.seq;
        clearTimeout(receipt);
        receipt = setTimeout(interrupted, 15000);
      }
      return;
    } catch {
      // Fall through to the same path as a closed socket.
    }
  }
  interrupted();
}

export function leave() {
  stopCamera();
  token = undefined;
  if (socket?.readyState === WebSocket.OPEN) socket.send('{"op":"end"}');
  detach();
}

let camera;
export function stopCamera() {
  if (!camera) return;
  clearTimeout(camera.timer);
  camera.stream?.getTracks().forEach((track) => track.stop());
  camera.video.srcObject = null;
  camera = undefined;
}

// Pass only a small grayscale buffer to the local Wasm decoder.
export async function scan(decode) {
  stopCamera();
  const video = document.querySelector('#pair-camera');
  const active = (camera = { video });
  function fail() {
    if (active !== camera) return;
    stopCamera();
    report('{"op":"camera_off"}');
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    if (active !== camera) return stream.getTracks().forEach((track) => track.stop());
    active.stream = stream;
    video.srcObject = stream;
    await video.play();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    function read() {
      if (active !== camera) return;
      try {
        const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
        const w = (canvas.width = Math.round(video.videoWidth * scale));
        const h = (canvas.height = Math.round(video.videoHeight * scale));
        ctx.drawImage(video, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const gray = new Uint8Array(w * h);
        for (let i = 0; i < gray.length; i++) gray[i] = data[4 * i + 1];
        const code = decode(w, h, gray);
        if (code) {
          stopCamera();
          report(JSON.stringify({ op: 'scanned', code }));
        } else {
          active.timer = setTimeout(read, 300);
        }
      } catch {
        fail();
      }
    }
    read();
  } catch {
    fail();
  }
}
