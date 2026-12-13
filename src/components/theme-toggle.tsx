'use client';
import {Moon,Sun} from 'lucide-react';
import {useEffect,useState} from 'react';
export function ThemeToggle(){const[dark,setDark]=useState(false);useEffect(()=>{const saved=localStorage.getItem('shipkit-theme');const active=saved==='dark';document.documentElement.classList.toggle('dark',active);setDark(active);},[]);function toggle(){const next=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',next);localStorage.setItem('shipkit-theme',next?'dark':'light');setDark(next);}return <button className="icon-button" aria-label={dark?'Switch to light theme':'Switch to dark theme'} onClick={toggle}>{dark?<Sun size={16}/>:<Moon size={16}/>}</button>}
