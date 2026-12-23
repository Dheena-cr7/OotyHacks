import {defineConfig} from 'vite'
export default defineConfig({build:{lib:{entry:'platform.tsx',name:'FirelineApp',formats:['iife'],fileName:()=> 'fireline.js'},outDir:'web',emptyOutDir:true},define:{'process.env.NODE_ENV':'"production"'}})
