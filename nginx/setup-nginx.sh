sudo cp nginx/nginx.conf /etc/nginx/sites-available/api.nextservicestation.co.uk
sudo nginx -t
sudo systemctl restart nginx