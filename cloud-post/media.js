// 视觉全部程序化绘制，不再加载位图素材；本模块只负责包内预制音频。
// 宿主可能在首次触摸前限制播放，点按时只补启暂停的音乐，不能在每次
// 推进时让整首曲子从头开始。
const tracks = new Map();

export function play(name) {
  if (typeof dy.createInnerAudioContext !== 'function') return;
  try {
    let track = tracks.get(name);
    if (!track) {
      track = dy.createInnerAudioContext();
      track.onError(error => console.warn('[穿城] 音频播放失败', name, error));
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
    console.warn('[穿城] 音频暂不可用', error);
  }
}

export function silence() {
  for (const [name, track] of tracks) {
    try {
      if (name === 'breeze') track.pause();
      else track.stop();
    } catch (error) {
      console.warn('[穿城] 音频暂停失败', name, error);
    }
  }
}
