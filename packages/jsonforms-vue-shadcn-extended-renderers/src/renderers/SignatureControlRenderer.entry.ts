import { signatureControlTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import SignatureControlRenderer from './SignatureControlRenderer.vue';

export const entry = { renderer: SignatureControlRenderer, tester: signatureControlTester };
