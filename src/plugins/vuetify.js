import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import {
  VAlert, VApp, VAppBar, VAppBarTitle, VAvatar, VBtn, VBtnToggle,
  VCard, VCardActions, VCardText, VCardTitle, VDialog, VDivider,
  VIcon, VMain, VSelect, VSpacer, VSwitch, VTextField, VTooltip,
} from 'vuetify/components';
import { Ripple } from 'vuetify/directives';

// 只註冊實際用緊嘅 components，唔好成個 Vuetify 塞入 bundle。
const vuetify = createVuetify({
  components: {
    VAlert, VApp, VAppBar, VAppBarTitle, VAvatar, VBtn, VBtnToggle,
    VCard, VCardActions, VCardText, VCardTitle, VDialog, VDivider,
    VIcon, VMain, VSelect, VSpacer, VSwitch, VTextField, VTooltip,
  },
  directives: { Ripple },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#0288d1',
          secondary: '#7c4dff',
        },
      },
    },
  },
  defaults: {
    VBtn: { rounded: 'lg' },
    VTextField: { variant: 'outlined' },
    VSelect: { variant: 'outlined' },
  },
});

export default vuetify;
