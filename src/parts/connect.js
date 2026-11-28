// Local media selection; decoder still decides whether a codec is supported.
const mime=/^(video|audio)\/(mp4|webm|ogg|mpeg|wav|x-wav|wave|aac|flac|x-flac|quicktime|x-m4a|x-matroska|3gpp|mp3)$/i;
const extension=/\.(mp4|m4v|webm|ogv|ogg|oga|mp3|wav|aac|flac|mov|m4a|mkv|3gp)$/i;
export function mediaAllowed(file){return !!file&&Number.isSafeInteger(file.size)&&file.size>0&&file.size<=1024*1024*1024&&(mime.test(file.type)||((!file.type||file.type==='application/octet-stream')&&extension.test(file.name||'')));}
