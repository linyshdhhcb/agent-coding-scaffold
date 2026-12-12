using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
public static class CounterBuild {
    public static void Build() {
        var args = Environment.GetCommandLineArgs();
        int index = Array.IndexOf(args, "-output");
        if (index < 0 || index + 1 >= args.Length) throw new ArgumentException("Missing -output");
        var options = new BuildPlayerOptions {
            scenes = new[] {"Assets/Scenes/Counter.unity"}, locationPathName = Path.GetFullPath(args[index + 1]),
            target = BuildTarget.StandaloneWindows64, options = BuildOptions.None
        };
        if (BuildPipeline.BuildPlayer(options).summary.result != BuildResult.Succeeded) throw new Exception("Player build failed");
    }
}
