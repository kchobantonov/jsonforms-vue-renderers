import { sliderContractTests } from '../../jsonforms-vue-extended-renderers/tests/support/sliderContract';
import { antdvRenderers } from '../src/renderers';

sliderContractTests(antdvRenderers, [], 'unsupported');
