import {notFound} from 'next/navigation'
import Portal from './portal'
export default async function Page({params}){
 const {view}=await params
 if(!['calls','diet','strong-60','today','account','admin'].includes(view))notFound()
 return <Portal view={view}/>
}
