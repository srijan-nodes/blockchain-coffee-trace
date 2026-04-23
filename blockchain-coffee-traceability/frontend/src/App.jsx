import { useState } from "react";

import { getContract }
from "./utils/contract";

import QRCode
from "qrcode.react";

export default function App() {

const [batchId,setBatchId]=useState("");

const [cid,setCID]=useState("");

const [qr,setQR]=useState("");

async function createBatch(){

const contract=
await getContract();

await contract.createBatch(
batchId,
cid
);

setQR(batchId);

alert("batch created");

}

return(

<div style={{padding:40}}>

<h1>

Coffee Traceability

</h1>

<input
placeholder="batch id"
onChange={e=>
setBatchId(
e.target.value
)}
/>

<input
placeholder="metadata cid"
onChange={e=>
setCID(
e.target.value
)}
/>

<button onClick={createBatch}>

create batch

</button>

{

qr &&

<QRCode
value={
"http://localhost:5173/"+qr
}
/>

}

</div>

);

}