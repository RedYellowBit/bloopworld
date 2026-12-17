import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// This island only uses local Meshopt GLBs. Share one loader and cache.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export function preloadModels(paths: string[]) {
  useLoader.preload(loader, paths)
}
export function useModels(paths: string[]) {
  return useLoader(loader, paths)
}
