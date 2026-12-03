import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, AudioLines } from 'lucide-react';

// The recorder stays local. Dictation is a separate optional browser capability.
export function VoicePractice({onText, disabled=false}: {onText:(text:string)=>void;disabled?:boolean;key?:string}) {
  const [recording,setRecording]=useState(false);
  const [dictating,setDictating]=useState(false);
  const [audio,setAudio]=useState('');
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  const rec=useRef<MediaRecorder|null>(null);
  const stream=useRef<MediaStream|null>(null);
  const recognition=useRef<any>(null);
  const active=useRef(true);
  const url=useRef('');
  const textHandler=useRef(onText); textHandler.current=onText;
  useEffect(()=>{active.current=true;return()=>{active.current=false; if(rec.current?.state==='recording')rec.current.stop();stream.current?.getTracks().forEach(t=>t.stop());recognition.current?.abort(); if(url.current)URL.revokeObjectURL(url.current);};},[]);
  async function startRecording(){
    setError('');setPending(true);
    try{
      if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('Trình duyệt không hỗ trợ ghi âm. Hãy dùng localhost hoặc HTTPS.');
      const input=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!active.current){input.getTracks().forEach(t=>t.stop());return;}
      stream.current=input;
      const recorder=new MediaRecorder(input); rec.current=recorder; const chunks:Blob[]=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=()=>{if(active.current)setError('Ghi âm bị lỗi.');input.getTracks().forEach(t=>t.stop());if(active.current)setRecording(false);};
      recorder.onstop=()=>{input.getTracks().forEach(t=>t.stop());if(!active.current)return;if(url.current)URL.revokeObjectURL(url.current);url.current=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));setAudio(url.current);setRecording(false);};
      recorder.start();setRecording(true);
    }catch(e){stream.current?.getTracks().forEach(t=>t.stop());if(active.current)setError((e as Error).message||'Không mở được microphone.');}
    finally{if(active.current)setPending(false);}
  }
  function dictate(){
    setError('');const w=window as any;const SR=w.SpeechRecognition||w.webkitSpeechRecognition;
    if(!SR){setError('Trình duyệt không có nhận diện giọng nói. Bạn vẫn có thể ghi âm và nhập văn bản.');return;}
    try{
      const r=new SR();recognition.current=r;r.lang='vi-VN';r.continuous=true;r.interimResults=false;
      r.onresult=(e:any)=>{let t='';for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)t+=e.results[i][0].transcript+' ';if(t.trim()&&active.current)textHandler.current(t.trim());};
      r.onstart=()=>{if(active.current)setDictating(true);};r.onend=()=>{if(active.current)setDictating(false);};r.onerror=(e:any)=>{if(active.current){setError('Không nhận diện được giọng nói ('+e.error+'). Bạn có thể nhập văn bản.');setDictating(false);}};setDictating(true);r.start();
    }catch{setError('Không khởi động được nhận diện giọng nói.');setDictating(false);}
  }
  return <div className="space-y-3 border-y border-slate-700 py-4">
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={disabled||pending||dictating} onClick={()=>recording?rec.current?.stop():void startRecording()} className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-bold disabled:opacity-40">{recording?<Square size={16}/>:<Mic size={16}/>} {recording?'Dừng ghi âm':pending?'Đang mở mic…':'Ghi âm nghe lại'}</button>
      <button type="button" disabled={disabled||recording||pending} onClick={()=>dictating?recognition.current?.stop():dictate()} className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-400/30 px-3 py-2 text-sm font-bold text-cyan-200 disabled:opacity-40"><AudioLines size={16}/> {dictating?'Dừng nhận diện':'Nói → văn bản'}</button>
    </div>
    {recording&&<p role="status" className="text-sm text-rose-300">● Đang ghi âm — hãy dừng trước khi chuyển phần.</p>}
    {dictating&&<p role="status" className="text-sm text-cyan-200">Đang nhận diện tiếng Việt — văn bản sẽ được thêm vào ô luyện nói.</p>}
    {audio&&<audio controls src={audio} className="w-full"/>}
    {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
    <p className="text-xs leading-relaxed text-slate-400">Ghi âm chỉ lưu tạm trong trình duyệt, không gửi AI. Nói → văn bản sử dụng dịch vụ nhận diện của trình duyệt (có thể gửi âm thanh cho nhà cung cấp trình duyệt). Có thể nhập hoặc sửa văn bản thủ công; AI chỉ đánh giá phần văn bản.</p>
  </div>;
}
