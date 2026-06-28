const API_BASE_URL =process.env.EXPO_PUBLIC_API_BASE_URL;

export const getLivePrices =
async()=>{

try{

const response=
await fetch(

`${API_BASE_URL}/api/market/live-prices`

);

return await response.json();

}

catch(error){

console.log(error);

return [];

}

};