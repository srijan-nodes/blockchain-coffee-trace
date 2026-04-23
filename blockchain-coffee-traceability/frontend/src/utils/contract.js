import { ethers } from "ethers";

export const address =
"0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

export const abi = [
"function createBatch(string,string)",
"function logBrew(string,string)",
"function linkBatches(string,string)"
];

export async function getContract() {

    const provider =
        new ethers.BrowserProvider(
            window.ethereum
        );

    await provider.send(
        "eth_requestAccounts",
        []
    );

    const signer =
        await provider.getSigner();

    return new ethers.Contract(
        address,
        abi,
        signer
    );
}