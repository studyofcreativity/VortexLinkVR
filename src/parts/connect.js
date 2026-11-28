// VortexLink Foundation — connect

export function mediaAllowed(file){return !!file&&/^(video|audio)\/(mp4|webm|ogg|mpeg|wav|x-wav|aac|flac|quicktime|x-m4a)$/.test(file.type)&&Number.isSafeInteger(file.size)&&file.size>0&&file.size<=1024*1024*1024;}
