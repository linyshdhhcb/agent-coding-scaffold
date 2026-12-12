using NUnit.Framework;
using TasksGame;
using UnityEngine;
public class CounterTests {
    [Test] public void TwoPressesAdvanceCount() {
        var go = new GameObject("Counter");
        try { var counter = go.AddComponent<Counter>(); counter.Increment(); counter.Increment(); Assert.AreEqual(2, counter.Count); }
        finally { Object.DestroyImmediate(go); }
    }
}
