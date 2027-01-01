"use client";
import {createContext,useContext} from "react";
import type {MiniSnapshot} from "@/lib/mini-price";
export const MiniContext=createContext<{snapshot:MiniSnapshot;city:string;setCity:(x:string)=>void;setBusy:(v:boolean)=>void}|null>(null);
export const useMini=()=>useContext(MiniContext);
