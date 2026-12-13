const {getDefaultConfig}=require('expo/metro-config');
const config=getDefaultConfig(__dirname);
// Only a standalone Android distribution can supply the native AdMob library.
config.resolver.resolveRequest=(context,name,platform)=>{
 if(name==='react-native-google-mobile-ads'){
   try{if(platform==='android')return context.resolveRequest(context,name,platform)}catch{}
   return {type:'empty'};
 }
 return context.resolveRequest(context,name,platform);
};
module.exports=config;
