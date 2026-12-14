import { sliderContractTests } from '../../jsonforms-vue-extended-renderers/tests/support/sliderContract';
import { shadcnRenderers } from '../src/renderers';

sliderContractTests(shadcnRenderers, [], 'unsupported');
