import {registerRoot} from 'remotion';
import layers from '../.remotion/layers.generated.json';
import {setRenderLayers} from './components/rigLayers';
import {RemotionRoot} from './Root';

setRenderLayers(layers);
registerRoot(RemotionRoot);
