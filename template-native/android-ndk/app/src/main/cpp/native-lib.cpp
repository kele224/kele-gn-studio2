#include <jni.h>

extern "C" JNIEXPORT jstring JNICALL
Java_com_kelegn_generated_MainActivity_nativeBuildInfo(JNIEnv *env, jobject) {
    return env->NewStringUTF("NDK natif actif");
}
