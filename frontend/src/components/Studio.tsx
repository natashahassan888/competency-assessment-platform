import {useState,useEffect} from 'react'
import {apiClient} from '../api/client'

// Keep the preview editable until the administrator publishes.
export function Studio(){
const [d,set]=useState<any>(),[msg,M]=useState('')
useEffect(()=>{apiClient.get('/certificates/design').then(r=>set(r.data)).catch(()=>M('Cannot load design'))},[])
if(!d)return <>{msg}</>
const labels:any={issuer:'Issuer',heading:'Heading',statement:'Award text',signer:'Signatory',position:'Designation',color:'Ink',nameSize:'Name size',days:'Validity in days'}
function update(k:string,v:any){set({...d,[k]:v});M('')}
return <details className="sa-card p-4 mb-4"><summary>Certificate design</summary>
<div className="row g-4 mt-1"><div className="col-lg-5">
{Object.keys(labels).map(k=><label className="form-label w-100" key={k}>{labels[k]}<input className="form-control w-100" type={k==='color'?'color':typeof d[k]==='number'?'number':'text'} value={d[k]} onChange={e=>update(k,typeof d[k]==='number'?+e.target.value:e.target.value)}/></label>)}
{['logo','signature'].map(k=><label className="form-label" key={k}>{k} (PNG up to 32 KB)
<input type="file" accept="image/png" className="form-control" onChange={e=>{
const file=e.target.files?.[0];if(!file)return
if(file.size>32000||file.type!=='image/png'){M('Choose a smaller PNG');return}
const reader=new FileReader();reader.onload=()=>update(k,reader.result);reader.readAsDataURL(file)
}}/>{d[k]&&<button className="btn btn-sm" onClick={()=>update(k,'')}>Remove</button>}</label>)}
<button className="btn btn-sage" onClick={async()=>{try{await apiClient.patch('/certificates/design',d);M('Published for new awards')}catch{M('Check fields and image sizes')}}}>Publish</button> {msg}</div>
<div className="col-lg-7"><div className="award-paper" style={{color:d.color}}>
{d.logo&&<img src={d.logo} alt="Logo"/>}<div>{d.issuer}</div><h3>{d.heading}</h3>
<i style={{fontSize:d.nameSize}}>Recipient name</i><p>{d.statement}</p><b>Assessment title</b><br/>
{d.signature&&<img src={d.signature} alt="Signature"/>}<div>{d.signer}</div>{d.position}</div></div></div></details>
}
