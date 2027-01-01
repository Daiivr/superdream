// Only audio from the cartridge supplied by the player is played.
// The original homebrew Sunseed contains no music.
export class CartridgeAudio {
 constructor(){this.ctx=null;this.gain=null;this.sources=new Set();this.next=0;this.muted=false}
 async unlock(){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;if(!this.ctx){this.ctx=new Audio();this.gain=this.ctx.createGain();this.gain.gain.value=this.muted?0:.7;this.gain.connect(this.ctx.destination)}await this.ctx.resume();return this.ctx.state==='running'}
 setMuted(value){this.muted=value;if(this.gain)this.gain.gain.value=value?0:.7;if(value)this.clear()}
 clear(){for(const s of this.sources)try{s.stop()}catch{}this.sources.clear();this.next=0}
 enqueue(data){if(!data||!data.samples.length||!this.ctx||this.ctx.state!=='running'||this.muted)return;
   const n=data.samples.length>>1,rate=data.rate;if(rate<8000||rate>192000)return;
   const now=this.ctx.currentTime;if(this.next>now+.18){this.clear();}if(this.next<now+.008)this.next=now+.035;
   const b=this.ctx.createBuffer(2,n,rate),l=b.getChannelData(0),r=b.getChannelData(1);
   for(let i=0;i<n;i++){l[i]=data.samples[i*2]/32768;r[i]=data.samples[i*2+1]/32768}
   const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.gain);this.sources.add(s);s.onended=()=>{this.sources.delete(s);s.disconnect()};s.start(this.next);this.next+=n/rate;
 }
}
