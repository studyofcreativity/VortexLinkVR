// Pure local playback helpers; no network or credentials.
export const rates=Object.freeze([.5,.75,1,1.25,1.5,2]);
export function seekTime(current,duration,delta){if(![current,duration,delta].every(Number.isFinite)||duration<=0)throw Error('Duración no disponible');return Math.max(0,Math.min(duration,current+delta));}
export function timeLabel(t){if(!Number.isFinite(t)||t<0)return '–:––';const n=Math.floor(t);return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;}
export function playbackStats(video){const q=video.getVideoPlaybackQuality?.();return {time:timeLabel(video.currentTime),duration:timeLabel(video.duration),dropped:Number.isFinite(q?.droppedVideoFrames)?q.droppedVideoFrames:null,total:Number.isFinite(q?.totalVideoFrames)?q.totalVideoFrames:null};}
export function playbackRate(value){const n=Number(value);if(!rates.includes(n))throw Error('Velocidad no admitida');return n;}
