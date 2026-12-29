plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val appId = "__APP_ID__"
val appSlug = "__APP_SLUG__"

android {
    namespace = "com.kelegn.generated"
    compileSdk = 35
    ndkVersion = "27.0.12077973"

    defaultConfig {
        applicationId = appId
        minSdk = 23
        targetSdk = 35
        versionCode = __VERSION_CODE__
        versionName = "__VERSION_NAME__"
        buildConfigField("String", "APP_SLUG", "\"$appSlug\"")
        externalNativeBuild {
            cmake {
                cppFlags += "-std=c++17"
            }
        }
    }

    buildFeatures {
        buildConfig = true
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
