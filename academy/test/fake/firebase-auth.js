/* Stand-in for Google sign-in. window.NEXT is who the "Google window" returns. The signed-in person is kept per tab. */
const key='fakeUser',L=[];let u=JSON.parse(sessionStorage.getItem(key)||'null');
export const getAuth=()=>({get currentUser(){return u&&{getIdToken:async()=>'tok-'+u.email}}});
export const onAuthStateChanged=(a,f)=>{L.push(f);setTimeout(()=>f(u),20)};
const set=x=>{u=x;x?sessionStorage.setItem(key,JSON.stringify(x)):sessionStorage.removeItem(key);window.__user=x;L.forEach(f=>f(x))};
window.__user=u;
export class GoogleAuthProvider{setCustomParameters(){}}
export const signInWithPopup=async()=>{if(!window.NEXT)throw{code:'auth/popup-closed-by-user'};set(window.NEXT)};
export const signOut=async()=>set(null);
