(function(root){
  'use strict';
  function calculate(input){
    const {mode,minutes,seconds,audio,margin}=input;
    if(!['target','estimate'].includes(mode)) throw new Error('اختر طريقة حساب صالحة.');
    if(!Number.isInteger(minutes)||!Number.isInteger(seconds)||minutes<0||seconds<0||seconds>59) throw new Error('أدخل مدة صحيحة: دقائق كاملة وثوانٍ من 0 إلى 59.');
    const duration=minutes*60+seconds;
    if(duration<=0||duration>86400) throw new Error('أدخل مدة أكبر من صفر ولا تتجاوز 24 ساعة.');
    if(![0,64,96,128,192,256,320].includes(audio)||![0,5,10].includes(margin)) throw new Error('اختر إعدادات صوت وهامش صالحة.');
    const ratio=1-margin/100;
    let video,total,reserve;
    if(mode==='target'){
      if(!Number.isFinite(input.target)||input.target<0.01||input.target>1000000) throw new Error('أدخل حجمًا مستهدفًا بين 0.01 و1,000,000 MB.');
      total=input.target;
      video=Math.floor(total*ratio*8000/duration-audio);
      if(video<1) throw new Error('هذا الحجم لا يكفي للصوت وإشارة الفيديو بهذه المدة. ارفع الحجم المستهدف، أو قلّل المدة أو معدل الصوت.');
      reserve=total*(margin/100);
    }else{
      if(!Number.isFinite(input.bitrate)||input.bitrate<1||input.bitrate>1000000) throw new Error('أدخل معدل فيديو بين 1 و1,000,000 kbps.');
      video=input.bitrate;
      total=(video+audio)*duration/8000/ratio;
      reserve=total*margin/100;
    }
    const videoMB=video*duration/8000;
    const audioMB=audio*duration/8000;
    return {mode,duration,video,audio,margin,total,reserve,videoMB,audioMB,payloadMB:videoMB+audioMB,plannedMB:videoMB+audioMB+reserve,unusedMB:Math.max(0,total-videoMB-audioMB-reserve)};
  }
  const api={calculate};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.VideoPlanner=api;
})(typeof window!=='undefined'?window:this);
