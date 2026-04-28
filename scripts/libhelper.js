/////////////////////////////////////////////////////////////////////////////////////
//                                                                                 //
//  Libhelper - .Net ActiveX Object loader by Arthur Liberman © 2010 - 2026        //
//                                                                                 //
//  Copyright © 2010 - 2026 Arthur Liberman. GPL-3.0-or-later; see License.txt.    //
//                                                                                 //
//  https://www.alcpu.com/CoreTemp                                                 //
//                                                                                 //
//  Email: arthur_liberman@hotmail.com                                             //   
//                                                                                 //
/////////////////////////////////////////////////////////////////////////////////////

// ################## CONFIGURATION ###################
var dllCLSID = "{083f5ae0-2b0a-11dd-bd0b-0800200c9a66}";
var Classname = "CoreTempReader.Reader";
var LibPath = "file:///" + System.Gadget.path.replace(new RegExp("\\\\", "g"), "/") + "/CoreTempReader.dll";
var LibName = "CoreTempReader";
// ####################################################

var debugOn = false;
var fSObj = new ActiveXObject("Scripting.FileSystemObject");
var oShell = new ActiveXObject("WScript.Shell");

function RegisterLibrary(regRoot) {
    var classRoot = regRoot + "\\Software\\Classes\\" + Classname + "\\";
    var clsidRoot = regRoot + "\\Software\\Classes\\CLSID\\" + dllCLSID + "\\";

    var object;
    try {        
        oShell.RegWrite(classRoot, Classname, "REG_SZ");        
        oShell.RegWrite(classRoot + "CLSID\\", dllCLSID, "REG_SZ");        
        oShell.RegWrite(clsidRoot, Classname, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\", "mscoree.dll", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\ThreadingModel", "Both", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\Class", Classname, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\Assembly", LibName + ", Version=1.0.2588.9125, Culture=neutral, PublicKeyToken=null", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\RuntimeVersion", "v4.0.30319", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\CodeBase", LibPath, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\1.0.2588.9125\\Class", Classname, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\1.0.2588.9125\\Assembly", LibName + ", Version=1.0.2588.9125, Culture=neutral, PublicKeyToken=null", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\1.0.2588.9125\\RuntimeVersion", "v4.0.30319", "REG_SZ");        
        oShell.RegWrite(clsidRoot + "InprocServer32\\1.0.2588.9125\\CodeBase", LibPath, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "ProgId\\", Classname, "REG_SZ");        
        oShell.RegWrite(clsidRoot + "ProgId\\Implemented Categories\\{df21d370-2b10-11dd-bd0b-0800200c9a66}\\", "", "REG_SZ");
        object = new ActiveXObject(Classname);
    }
    catch (err) {
        object = null;
        debugLog("RegisterLibrary: " + err.name + " - Number: " +  err.number + "; Description: " + err.description + "; Message: " + err.message);
    }
    return object;
}

function UnregisterLibrary(regRoot) {
    var classRoot = regRoot + "\\Software\\Classes\\" + Classname + "\\";
    var clsidRoot = regRoot + "\\Software\\Classes\\CLSID\\" + dllCLSID + "\\";
    try {
        oShell.RegDelete(clsidRoot + "ProgId\\Implemented Categories\\{df21d370-2b10-11dd-bd0b-0800200c9a66}\\");
        oShell.RegDelete(clsidRoot + "ProgId\\Implemented Categories\\");
        oShell.RegDelete(clsidRoot + "ProgId\\");
        oShell.RegDelete(clsidRoot + "InprocServer32\\1.0.2588.9125\\");
        oShell.RegDelete(clsidRoot + "InprocServer32\\");
        oShell.RegDelete(clsidRoot);
        oShell.RegDelete(classRoot + "CLSID\\");
        oShell.RegDelete(classRoot);
    }
    catch (err) {
        return false;
    }
    return true;
}

function FreeLibrary() {
    var ret;
    ret = UnregisterLibrary("HKCU");
    if (!ret) {
        ret = UnregisterLibrary("HKLM");
    }
    return ret;
}

function GetLibrary() {
    var Lib;
    debugLog("");
    Lib = RegisterLibrary("HKCU");
    if (Lib == null) {
        UnregisterLibrary("HKCU");
        Lib = RegisterLibrary("HKLM");
    }
    if (Lib == null) {
        UnregisterLibrary("HKLM");
    }
    return Lib;
}

// Debuglog
function debugLog(str, resetContent) {
    try {
        var text = str.toString();
        System.Debug.outputString(text);
        if (debugOn) {
            var iFlag = resetContent === true ? 2 : 8;
            var debugLogFile = fSObj.OpenTextFile(System.Gadget.path + "\\debug.txt", iFlag);

            debugLogFile.WriteLine(new Date().toLocaleString() + ": " + text);
            debugLogFile.Close();
            debugLogFile = null;
        }
    }
    catch (err) {
        System.Debug.outputString(err.message);
    }
}

function initDebug() {
    try {
        var debugLogFile = fSObj.OpenTextFile(System.Gadget.path + "\\debug.txt", 8, true);
        debugLogFile.Close();
        debugOn = true;
    }
    catch (err) {
        debugOn = false;
    }
}
