import type { AnchorHTMLAttributes } from 'react';
export default function Link({href,...props}:AnchorHTMLAttributes<HTMLAnchorElement>){
  // The archived J2 prototype is not part of the external portal.
  if(href==='/')return null;
  return <a href={href} {...props}/>;
}
