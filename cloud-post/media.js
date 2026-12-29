// 首帧共享素材统一解码，避免切到详情时重新创建 Image。失败时保留其他
// 已就绪的帧，绘制层会用静态小鸟或备用轮廓替代，不让单张坏图卡住启动。
export const art = {};
const names = ['sky', 'rotor', 'logo', 'cloud', 'gate', 'button', 'letter',
  'pip0', 'pip1', 'pip2', 'pip3', 'pip4'];

export function prepareArt(invalidate) {
  return Promise.all(names.map(key => new Promise(resolve => {
    const image = new Image();
    const timer = setTimeout(() => {
      console.warn('[云朵邮差] 贴图超时', key);
      resolve();
    }, 1800);
    image.onload = () => {
      clearTimeout(timer);
      art[key] = image;
      invalidate();
      resolve();
    };
    image.onerror = () => {
      clearTimeout(timer);
      console.warn('[云朵邮差] 贴图读取失败', key);
      resolve();
    };
    image.src = 'art/' + key + (key === 'sky' ? '.jpg' : '.png');
  })));
}

// 仅播放包内预制音频。宿主可能在首次触摸前限制播放，点按时只补启
// 暂停的音乐，不能在每次扑翼时让整首曲子从头开始。
const tracks = new Map();
export function play(name) {
  if (typeof dy.createInnerAudioContext !== 'function') return;
  try {
    let track = tracks.get(name);
    if (!track) {
      track = dy.createInnerAudioContext();
      track.onError(error => console.warn('[云朵邮差] 音频播放失败', name, error));
      track.loop = name === 'breeze';
      track.volume = track.loop ? 0.5 : 0.85;
      track.src = `audio/${name}.mp3`;
      tracks.set(name, track);
    } else if (name === 'breeze') {
      if (!track.paused) return;
    } else {
      track.seek(0);
    }
    track.play();
  } catch (error) {
    console.warn('[云朵邮差] 音频暂不可用', error);
  }
}

export function silence() {
  for (const [name, track] of tracks) {
    try {
      if (name === 'breeze') track.pause();
      else track.stop();
    } catch (error) {
      console.warn('[云朵邮差] 音频暂停失败', name, error);
    }
  }
}
