// // pestInferenceService.js
// import * as ort from 'onnxruntime-react-native';
// import * as FileSystem from 'expo-file-system/legacy';
// import { Asset } from 'expo-asset';

// const MODEL_LABELS = [
//   'Blight',
//   'Common_Rust', 
//   'Fall_Armyworm',
//   'Gray_Leaf_Spot',
//   'Healthy_Maize',
//   'Northern_Leaf_Blight',
// ];

// let session = null;

// const getModelPath = async () => {
//   const asset = Asset.fromModule(require('../../assets/models/best.onnx'));
//   await asset.downloadAsync();
//   return asset.localUri.replace('file://', '');
// };

// export const loadPestModel = async () => {
//   if (session) return session;

//   console.log('ort object:', JSON.stringify(Object.keys(ort)));
  
//   const modelPath = await getModelPath();
//   console.log('Loading model from:', modelPath);

//   session = await ort.InferenceSession.create(modelPath);
//   return session;
// };

// export const runPestInference = async (imageUri) => {
//   if (!session) await loadPestModel();

//   const { Tensor } = await import('onnxruntime-react-native');

//   // Read and decode image — mirrors Flutter's img.decodeImage
//   const jpeg = require('jpeg-js');
//   const base64 = await FileSystem.readAsStringAsync(imageUri, {
//     encoding: FileSystem.EncodingType.Base64,
//   });
//   const rawImageData = jpeg.decode(
//     Buffer.from(base64, 'base64'),
//     { useTArray: true }
//   );

//   // Normalize with ImageNet mean/std → BCHW Float32
//   // Mirrors Flutter model_service.dart exactly
//   const inputSize = 320;
//   const hw = inputSize * inputSize;
//   const floatArray = new Float32Array(3 * hw);

//   const mean = [0.485, 0.456, 0.406];
//   const std  = [0.229, 0.224, 0.225];

//   for (let y = 0; y < inputSize; y++) {
//     for (let x = 0; x < inputSize; x++) {
//       const srcIdx  = (y * rawImageData.width + x) * 4;
//       const i       = y * inputSize + x;

//       floatArray[i]          = (rawImageData.data[srcIdx]     / 255 - mean[0]) / std[0]; // R
//       floatArray[hw + i]     = (rawImageData.data[srcIdx + 1] / 255 - mean[1]) / std[1]; // G
//       floatArray[2 * hw + i] = (rawImageData.data[srcIdx + 2] / 255 - mean[2]) / std[2]; // B
//     }
//   }

//   // Input name is 'images' — confirmed from Flutter: {'images': inputTensor}
//   const inputTensor = new Tensor('float32', floatArray, [1, 3, inputSize, inputSize]);
//   const results = await session.run({ images: inputTensor });

//   // Output name is 'output0' — confirmed from Flutter: outputs['output0']
//   const outputTensor = results['output0'];
//   const probs = outputTensor.data;

//   // Flatten if nested — mirrors Flutter's rawList.first is List check
//   const flatProbs = Array.isArray(probs[0]) ? probs[0] : Array.from(probs);

//   // Argmax
//   let bestIdx = 0;
//   let maxProb = flatProbs[0];
//   for (let i = 1; i < flatProbs.length; i++) {
//     if (flatProbs[i] > maxProb) {
//       maxProb = flatProbs[i];
//       bestIdx = i;
//     }
//   }

//   console.log('Probs:', flatProbs);
//   console.log(`[${bestIdx}] ${MODEL_LABELS[bestIdx]} = ${(maxProb * 100).toFixed(1)}%`);

//   return {
//     labelKey: MODEL_LABELS[bestIdx],
//     displayLabel: MODEL_DISPLAY_LABELS[bestIdx],
//     confidence: maxProb * 100,
//     isHealthy: MODEL_LABELS[bestIdx] === 'Healthy_Maize',
//   };
// };

import * as FileSystem from 'expo-file-system/legacy';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

// Nothing to load on device
export const loadPestModel = async () => true;

export const runPestInference = async (imageUri, crop = 'maize') => {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const response = await fetch(`${API_BASE_URL}/api/ml/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ image: base64, crop }),
  });

  if (!response.ok) throw new Error('Inference failed');
  return await response.json();
};