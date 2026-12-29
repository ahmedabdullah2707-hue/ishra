/** أندرويد يحط شريط شبه شفاف ورا أزرار النظام الثلاثة تحت الشريط السفلي. نطفيه حتى يطلع مثل الآيفون والويب */
const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

module.exports = (config) =>
  withAndroidStyles(config, (c) => {
    c.modResults = AndroidConfig.Styles.assignStylesValue(c.modResults, {
      add: true, parent: AndroidConfig.Styles.getAppThemeGroup(), name: "android:enforceNavigationBarContrast", value: "false", targetApi: "29",
    });
    return c;
  });
