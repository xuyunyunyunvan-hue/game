function theatreAudio(bank,load,error){
  const ctx=new (window.AudioContext||window.webkitAudioContext)()
  const master=ctx.createGain()
  master.connect(ctx.destination)
  const clips=new Map(), channels=new Map()
  let paused=false,ready=false,muted=false
  function resume(){
    if(!paused&&ctx.state!=='running')ctx.resume().catch(console.warn)
  }
  for(const event of ['pointerdown','keydown','touchend','click'])window.addEventListener(event,resume,{capture:true})
  async function prepare(scene){
    ready=false
    const needed=bank.scenes[scene]
    const work=needed.filter(k=>!clips.has(k))
    try{
      const buffers=new Map()
      for(const id of work){
        const file=bank.index[id][0]
        if(!buffers.has(file))buffers.set(file,load(file))
      }
      const decode=async()=>{
        while(work.length){
          const id=work.shift(),[file,start,end]=bank.index[id]
          const bytes=await buffers.get(file)
          const sound=await ctx.decodeAudioData(await bytes.slice(start,end).arrayBuffer())
          clips.set(id,sound)
        }
      }
      await Promise.all([decode(),decode(),decode()])
      for(const id of clips.keys())if(!needed.includes(id))clips.delete(id)
      ready=true
    }catch(e){error(e)}
  }
  function channel(n){
    if(!channels.has(n)){
      const gain=ctx.createGain()
      gain.connect(master)
      channels.set(n,{gain,voice:null})
    }
    return channels.get(n)
  }
  function stop(c){
    if(c.voice){c.voice.stop();c.voice=null}
  }
  function command(n,op,id,value){
    if(op===4){
      paused=!!value
      if(paused)ctx.suspend().catch(console.warn)
      else resume()
      return
    }
    if(op===5){
      if(muted!==!!value){
        muted=!!value
        master.gain.value=muted?0:1
      }
      return
    }
    const c=channel(n)
    if(op===0){c.gain.gain.value=Math.max(0,value);return}
    if(op===2){stop(c);return}
    const buffer=clips.get(id)
    if(!buffer){
      if(ready)console.warn('Missing sound',id)
      return
    }
    const src=ctx.createBufferSource()
    src.buffer=buffer
    let volume=null
    if(op===3){
      volume=ctx.createGain()
      volume.gain.value=value
      volume.connect(c.gain)
      src.connect(volume)
    }else{
      stop(c)
      src.loop=!!value
      src.connect(c.gain)
      c.voice=src
      c.start=ctx.currentTime
    }
    src.onended=()=>{
      if(c.voice===src)c.voice=null
      src.disconnect()
      if(volume)volume.disconnect()
    }
    src.start()
  }
  function time(n){
    const c=channels.get(n)
    if(!c||!c.voice)return -1
    const t=ctx.currentTime-c.start,len=c.voice.buffer.duration
    return c.voice.loop?t%len:Math.min(t,len)
  }
  return {command,prepare,time,get ready(){return ready}}
}
