using UnityEngine;
namespace TasksGame {
    public sealed class Counter : MonoBehaviour {
        public int Count { get; private set; }
        public void Increment() { Count++; }
        void OnGUI() {
            if (GUI.Button(new Rect(64, 64, 240, 96), "Count: " + Count)) Increment();
        }
    }
}
