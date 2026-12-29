/* Stand-in for Google sign-in. window.NEXT is who the "Google window" returns. The signed-in person is kept per tab. */
const key='fakeUser',L=[];let u=JSON.parse(sessionStorage.getItem(key)||'null');
export const getAuth=()=>({get currentUser(){return u}});
export const onAuthStateChanged=(a,f)=>{L.push(f);setTimeout(()=>f(u),20)};
const set=x=>{u=x;x?sessionStorage.setItem(key,JSON.stringify(x)):sessionStorage.removeItem(key);window.__user=x;L.forEach(f=>f(x))};
window.__user=u;
export class GoogleAuthProvider{constructor(){this.s=[]}addScope(x){this.s.push(x)}setCustomParameters(){}static credentialFromResult(r){return r&&r.t?{accessToken:r.t}:null}}
export const reauthenticateWithPopup=async(u,g)=>{if(window.POPUP)throw{code:window.POPUP};return{t:g.s.length===2?'pass':'none'}};
export const signInWithPopup=async(a,g)=>{if(!window.NEXT)throw{code:'auth/popup-closed-by-user'};window.ASKED=g&&g.s;set(window.NEXT);return{t:g&&g.s&&g.s.length?'pass':null}};
export const signOut=async()=>set(null);
