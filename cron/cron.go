package cron

import (
	"fmt"
	"log"
	"os/exec"
)

func RunFuelScript() {
	fmt.Println("Running Python script...")
	cmd := exec.Command("uv", "scripts/fuel/fuel.py", "--create --scrape --fill")
	output, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("Error running Python script: %v, output: %s", err, output)
		return
	}
	fmt.Printf("Python script output:\n%s", output)
}
